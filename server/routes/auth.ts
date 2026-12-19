import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import speakeasy from 'speakeasy';
import { ENV } from '../config/env.js';
import {
  activateTotpSecret,
  consumePasswordResetToken,
  createPasswordResetToken,
  disableTotpSecret,
  getAdminByEmail,
  getAdminById,
  recordAdminFailedLogin,
  resetAdminLockout,
  savePendingTotpSecret,
  updateAdminPasswordHash,
} from '../db/database.js';
import {
  ADMIN_COOKIE_NAME,
  type AuthenticatedAdminRequest,
  authRateLimiter,
  clearAdminSessionCookie,
  getClientIp,
  issueCsrfCookieAndToken,
  requireAdminAuth,
  setAdminSessionCookie,
} from '../middleware/security.js';
import { sendSecurityAlert } from '../utils/securityAlert.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  totpConfirmSchema,
  totpDisableSchema,
  verify2faSchema,
} from '../validation/schemas.js';

const router = Router();

const MAX_DB_LOCKOUT_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
// Precomputed dummy cost-12 hash so non-existent emails still consume comparable bcrypt time
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKcEeO7u7xX0lB9V8vX3/uN6S1A8c5eW8V5eO';

router.get('/csrf', (req, res) => {
  const csrfToken = issueCsrfCookieAndToken(req, res);
  res.json({ csrfToken });
});

router.get('/session', async (req, res) => {
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  if (typeof token !== 'string' || !token) {
    res.json({ authenticated: false });
    return;
  }
  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;
    if (
      decoded.type !== 'session' ||
      decoded.role !== 'admin' ||
      typeof decoded.sub !== 'string'
    ) {
      res.json({ authenticated: false });
      return;
    }
    const user = await getAdminById(decoded.sub);
    if (!user) {
      res.json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      email: user.email,
      totpEnabled: user.totp_enabled === 1,
    });
  } catch {
    res.json({ authenticated: false });
  }
});

router.post('/login', authRateLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid login credentials format.' });
    return;
  }

  const { email, password, totpCode } = parsed.data;
  const ip = getClientIp(req);
  const user = await getAdminByEmail(email);

  if (user && user.locked_until && Date.now() < user.locked_until) {
    res.status(423).json({
      error: 'Account temporarily locked due to repeated failed attempts.',
      lockedUntil: user.locked_until,
    });
    return;
  }

  const passwordValid = await bcrypt.compare(
    password,
    user ? user.password_hash : DUMMY_BCRYPT_HASH
  );

  if (!user || !passwordValid) {
    if (user) {
      const lockState = await recordAdminFailedLogin(
        user.id,
        MAX_DB_LOCKOUT_ATTEMPTS,
        LOCKOUT_WINDOW_MS
      );
      void sendSecurityAlert({
        type: lockState.lockedUntil ? 'BRUTE_FORCE_LOCKOUT' : 'FAILED_LOGIN',
        severity: lockState.lockedUntil ? 'critical' : 'warning',
        ip,
        path: req.originalUrl,
        details: `Failed admin login for ${email} (attempt ${lockState.failedAttempts}).`,
      });
      if (lockState.lockedUntil) {
        res.status(423).json({
          error: 'Account locked for 15 minutes after 5 failed attempts.',
          lockedUntil: lockState.lockedUntil,
        });
        return;
      }
      res.status(401).json({
        error: 'Invalid email or password.',
        remainingAttempts: Math.max(
          0,
          MAX_DB_LOCKOUT_ATTEMPTS - lockState.failedAttempts
        ),
      });
      return;
    }

    void sendSecurityAlert({
      type: 'FAILED_LOGIN',
      severity: 'warning',
      ip,
      path: req.originalUrl,
      details: `Failed admin login for unknown account: ${email}`,
    });
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  // If 2FA (TOTP) is enabled, verify code or issue 3-min short challenge token
  if (user.totp_enabled === 1 && user.totp_secret) {
    if (!totpCode) {
      const tempChallengeToken = jwt.sign(
        { sub: user.id, type: '2fa_pending' },
        ENV.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: '3m' }
      );
      res.json({
        requires2FA: true,
        tempChallengeToken,
      });
      return;
    }

    const totpValid = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token: totpCode,
      window: 1,
    });

    if (!totpValid) {
      const lockState = await recordAdminFailedLogin(
        user.id,
        MAX_DB_LOCKOUT_ATTEMPTS,
        LOCKOUT_WINDOW_MS
      );
      void sendSecurityAlert({
        type: 'FAILED_LOGIN',
        severity: 'warning',
        ip,
        path: req.originalUrl,
        details: `Invalid 2FA TOTP code for ${email}.`,
      });
      res.status(401).json({
        error: 'Invalid 2FA authenticator code.',
        remainingAttempts: Math.max(
          0,
          MAX_DB_LOCKOUT_ATTEMPTS - lockState.failedAttempts
        ),
      });
      return;
    }
  }

  await resetAdminLockout(user.id);
  setAdminSessionCookie(res, user.id);
  res.json({
    ok: true,
    email: user.email,
    totpEnabled: user.totp_enabled === 1,
  });
});

router.post('/verify-2fa', authRateLimiter, async (req, res) => {
  const parsed = verify2faSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid 2FA verification payload.' });
    return;
  }

  const { tempChallengeToken, totpCode } = parsed.data;
  const ip = getClientIp(req);

  try {
    const decoded = jwt.verify(tempChallengeToken, ENV.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;

    if (decoded.type !== '2fa_pending' || typeof decoded.sub !== 'string') {
      res.status(401).json({ error: 'Invalid or expired 2FA challenge.' });
      return;
    }

    const user = await getAdminById(decoded.sub);
    if (!user || !user.totp_secret || user.totp_enabled !== 1) {
      res.status(401).json({ error: 'Invalid 2FA account state.' });
      return;
    }

    if (user.locked_until && Date.now() < user.locked_until) {
      res.status(423).json({
        error: 'Account temporarily locked.',
        lockedUntil: user.locked_until,
      });
      return;
    }

    const ok = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token: totpCode,
      window: 1,
    });

    if (!ok) {
      const lockState = await recordAdminFailedLogin(
        user.id,
        MAX_DB_LOCKOUT_ATTEMPTS,
        LOCKOUT_WINDOW_MS
      );
      void sendSecurityAlert({
        type: 'FAILED_LOGIN',
        severity: 'warning',
        ip,
        path: req.originalUrl,
        details: `Failed 2FA step for ${user.email}.`,
      });
      res.status(401).json({
        error: 'Invalid 2FA authenticator code.',
        remainingAttempts: Math.max(
          0,
          MAX_DB_LOCKOUT_ATTEMPTS - lockState.failedAttempts
        ),
      });
      return;
    }

    await resetAdminLockout(user.id);
    setAdminSessionCookie(res, user.id);
    res.json({
      ok: true,
      email: user.email,
      totpEnabled: true,
    });
  } catch {
    res.status(401).json({ error: 'Expired 2FA challenge token.' });
  }
});

router.post('/logout', (_req, res) => {
  clearAdminSessionCookie(res);
  res.json({ ok: true });
});

router.post(
  '/2fa/setup',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res) => {
    const admin = req.adminUser!;
    const secret = speakeasy.generateSecret({
      name: `La Suisse Automobiles (${admin.email})`,
      issuer: 'La Suisse Automobiles',
      length: 20,
    });

    await savePendingTotpSecret(admin.id, secret.base32);
    const otpauthUrl = secret.otpauth_url || '';
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    res.json({
      qrCodeDataUrl,
      manualEntryKey: secret.base32,
    });
  }
);

router.post(
  '/2fa/confirm',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res) => {
    const parsed = totpConfirmSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid 6-digit authenticator code required.' });
      return;
    }

    const user = await getAdminById(req.adminUser!.id);
    if (!user || !user.pending_totp_secret) {
      res.status(400).json({ error: 'No pending 2FA setup found.' });
      return;
    }

    const ok = speakeasy.totp.verify({
      secret: user.pending_totp_secret,
      encoding: 'base32',
      token: parsed.data.totpCode,
      window: 1,
    });

    if (!ok) {
      res.status(400).json({ error: 'Invalid 6-digit 2FA code.' });
      return;
    }

    await activateTotpSecret(user.id, user.pending_totp_secret);
    void sendSecurityAlert({
      type: 'ADMIN_2FA_ENABLED',
      severity: 'info',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: `TOTP 2FA enabled for admin ${user.email}.`,
    });

    res.json({ ok: true, totpEnabled: true });
  }
);

router.post(
  '/2fa/disable',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res) => {
    const parsed = totpDisableSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Current password required.' });
      return;
    }

    const user = await getAdminById(req.adminUser!.id);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const pwdOk = await bcrypt.compare(
      parsed.data.currentPassword,
      user.password_hash
    );
    if (!pwdOk) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    if (user.totp_enabled === 1 && user.totp_secret) {
      if (
        !parsed.data.totpCode ||
        !speakeasy.totp.verify({
          secret: user.totp_secret,
          encoding: 'base32',
          token: parsed.data.totpCode,
          window: 1,
        })
      ) {
        res.status(401).json({ error: 'Valid 2FA code required to disable 2FA.' });
        return;
      }
    }

    await disableTotpSecret(user.id);
    res.json({ ok: true, totpEnabled: false });
  }
);

router.post(
  '/change-password',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'New password must be at least 8 characters long.',
      });
      return;
    }

    const user = await getAdminById(req.adminUser!.id);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const pwdValid = await bcrypt.compare(
      parsed.data.currentPassword,
      user.password_hash
    );
    if (!pwdValid) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await updateAdminPasswordHash(user.id, newHash);
    setAdminSessionCookie(res, user.id);

    void sendSecurityAlert({
      type: 'PASSWORD_CHANGED',
      severity: 'info',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: `Admin password rotated for ${user.email}.`,
    });

    res.json({ ok: true });
  }
);

// Non-network local hook for delivery verification if desired without leaking HTTP responses
type ResetDeliveryHook = (email: string, rawToken: string) => void;
let resetDeliveryHook: ResetDeliveryHook | null = null;
export function setResetDeliveryHookForTest(hook: ResetDeliveryHook | null): void {
  resetDeliveryHook = hook;
}

router.post('/forgot-password', authRateLimiter, async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email address is required.' });
    return;
  }

  const user = await getAdminByEmail(parsed.data.email);
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');
    const expiresAtMs = Date.now() + 15 * 60 * 1000;

    await createPasswordResetToken(user.id, tokenHash, expiresAtMs);

    void sendSecurityAlert({
      type: 'PASSWORD_RESET_REQUESTED',
      severity: 'warning',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: `Password reset token generated (15m TTL) for ${user.email}.`,
    });

    if (resetDeliveryHook) {
      resetDeliveryHook(user.email, rawToken);
    }
  }

  // Uniform non-enumerating response; raw token is never returned in API payload
  res.json({
    ok: true,
    message:
      'If that account exists, a 15-minute password reset link has been dispatched.',
  });
});

router.post('/reset-password', authRateLimiter, async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reset token or password format.' });
    return;
  }

  const tokenHash = crypto
    .createHash('sha256')
    .update(parsed.data.token)
    .digest('hex');

  const consumed = await consumePasswordResetToken(tokenHash);
  if (!consumed.ok) {
    res.status(400).json({ error: 'Reset token is invalid or has expired.' });
    return;
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await updateAdminPasswordHash(consumed.userId, newHash);
  await resetAdminLockout(consumed.userId);

  void sendSecurityAlert({
    type: 'PASSWORD_CHANGED',
    severity: 'info',
    ip: getClientIp(req),
    path: req.originalUrl,
    details: 'Admin password updated via single-use reset token.',
  });

  res.json({ ok: true });
});

export default router;
