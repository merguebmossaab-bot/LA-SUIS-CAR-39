import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { getAdminById } from '../db/database.js';
import { sendSecurityAlert } from '../utils/securityAlert.js';

export interface AuthenticatedAdminRequest extends Request {
  adminUser?: {
    id: string;
    email: string;
    totpEnabled: boolean;
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

export function forceHttpsAndHsts(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  );

  if (ENV.IS_PROD) {
    const protoHeader = req.headers['x-forwarded-proto'];
    const isHttps =
      req.secure ||
      (typeof protoHeader === 'string' && protoHeader.split(',')[0].trim() === 'https');
    if (!isHttps && req.headers.host) {
      res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
      return;
    }
  }
  next();
}

export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'https:', 'data:', 'blob:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
  frameguard: { action: 'deny' },
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  crossOriginResourcePolicy: { policy: 'same-origin' },
});

export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const origin = req.headers.origin;
  if (origin && !ENV.ALLOWED_ORIGINS.includes(origin)) {
    void sendSecurityAlert({
      type: 'CORS_VIOLATION',
      severity: 'warning',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: `Blocked untrusted Origin header: ${origin}`,
    });
    res.status(403).json({ error: 'Origin not allowed by CORS policy.' });
    return;
  }

  const handler = cors({
    origin: (reqOrigin, cb) => {
      if (!reqOrigin || ENV.ALLOWED_ORIGINS.includes(reqOrigin)) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    exposedHeaders: [],
  });

  handler(req, res, next);
}

export const globalApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const emailPart =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    return `${ipKeyGenerator(getClientIp(req))}:${emailPart}`;
  },
  handler: (req, res) => {
    void sendSecurityAlert({
      type: 'BRUTE_FORCE_LOCKOUT',
      severity: 'critical',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: 'Express rate-limit exceeded on /api/auth/* (5 attempts / 15m).',
    });
    res.status(429).json({
      error: 'Too many authentication attempts. Try again in 15 minutes.',
    });
  },
});

export const publicFormLimiter = rateLimit({
  windowMs: 2 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please wait before submitting again.' },
});

const EXPLOIT_PATTERNS: RegExp[] = [
  /<\s*script\b/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /\bon(?:error|load|click|mouseover|focus)\s*=/i,
  /\bunion\s+(?:all\s+)?select\b/i,
  /(['"`])\s*(?:or|and)\s+\1?\d+\1?\s*=\s*\1?\d+/i,
  /;\s*(?:drop|delete|truncate|alter|exec)\s+/i,
  /(['";])\s*--/i,
];

function containsExploitPayload(value: unknown, depth = 0): string | null {
  if (depth > 6 || value === null || value === undefined) return null;
  if (typeof value === 'string') {
    for (const pattern of EXPLOIT_PATTERNS) {
      if (pattern.test(value)) {
        return value.slice(0, 120);
      }
    }
    return null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = containsExploitPayload(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (typeof value === 'object') {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (key === 'image' && typeof val === 'string' && val.startsWith('data:image/')) {
        continue;
      }
      const hit = containsExploitPayload(val, depth + 1);
      if (hit) return hit;
    }
  }
  return null;
}

export function botFirewallAndPayloadGuard(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Check honeypot field `_hp` silently if populated
  if (
    req.body &&
    typeof req.body === 'object' &&
    typeof (req.body as Record<string, unknown>)._hp === 'string' &&
    ((req.body as Record<string, unknown>)._hp as string).trim().length > 0
  ) {
    res.status(400).json({ error: 'Invalid request submission.' });
    return;
  }

  const queryHit = containsExploitPayload(req.query);
  const bodyHit = containsExploitPayload(req.body);
  const hit = queryHit || bodyHit;

  if (hit) {
    void sendSecurityAlert({
      type: 'SQLI_XSS_ATTEMPT',
      severity: 'critical',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: `Blocked malicious payload signature: ${hit}`,
    });
    res.status(400).json({
      error: 'Input contains disallowed characters or unsafe syntax.',
    });
    return;
  }

  next();
}

export const CSRF_COOKIE_NAME = 'lsc_csrf';
export const ADMIN_COOKIE_NAME = 'lsc_admin_token';

export function issueCsrfCookieAndToken(req: Request, res: Response): string {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  const token =
    typeof existing === 'string' && /^[a-f0-9]{64}$/.test(existing)
      ? existing
      : crypto.randomBytes(32).toString('hex');

  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: ENV.IS_PROD,
    sameSite: 'strict',
    path: '/',
    maxAge: 2 * 60 * 60 * 1000,
  });

  return token;
}

export function requireCsrf(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    cookieToken.length !== headerToken.length ||
    cookieToken.length < 32
  ) {
    void sendSecurityAlert({
      type: 'CSRF_VIOLATION',
      severity: 'warning',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: 'Missing or invalid CSRF double-submit token.',
    });
    res.status(403).json({ error: 'Invalid or missing CSRF token.' });
    return;
  }

  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(headerToken, 'utf8');
  if (!crypto.timingSafeEqual(a, b)) {
    void sendSecurityAlert({
      type: 'CSRF_VIOLATION',
      severity: 'critical',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: 'CSRF token mismatch.',
    });
    res.status(403).json({ error: 'Invalid CSRF token.' });
    return;
  }

  next();
}

export function setAdminSessionCookie(res: Response, adminId: string): void {
  const token = jwt.sign(
    { sub: adminId, role: 'admin', type: 'session' },
    ENV.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '20m' }
  );

  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: ENV.IS_PROD,
    sameSite: 'strict',
    path: '/',
    maxAge: 20 * 60 * 1000,
  });
}

export function clearAdminSessionCookie(res: Response): void {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: ENV.IS_PROD,
    sameSite: 'strict',
    path: '/',
  });
}

export async function requireAdminAuth(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  if (typeof token !== 'string' || !token) {
    void sendSecurityAlert({
      type: 'UNAUTHORIZED_ADMIN_ACCESS',
      severity: 'warning',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: 'Attempted admin route access without session cookie.',
    });
    res.status(401).json({ error: 'Authentication required.' });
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
      throw new Error('Invalid session claim');
    }

    const user = await getAdminById(decoded.sub);
    if (!user) {
      throw new Error('User no longer exists');
    }

    req.adminUser = {
      id: user.id,
      email: user.email,
      totpEnabled: user.totp_enabled === 1,
    };
    next();
  } catch {
    void sendSecurityAlert({
      type: 'UNAUTHORIZED_ADMIN_ACCESS',
      severity: 'critical',
      ip: getClientIp(req),
      path: req.originalUrl,
      details: 'Invalid or tampered admin session JWT.',
    });
    res.status(401).json({ error: 'Session expired or invalid.' });
  }
}

export function blockSensitivePaths(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const lower = req.path.toLowerCase();
  const forbiddenPrefixes = [
    '/.env',
    '/.git',
    '/server',
    '/src',
    '/node_modules',
    '/backups',
    '/data',
  ];
  const forbiddenSuffixes = [
    '.env',
    '.db',
    '.sqlite',
    '.sqlite3',
    '.enc',
    '.ts',
    '.tsx',
    '.map',
  ];

  if (
    forbiddenPrefixes.some((p) => lower.startsWith(p)) ||
    forbiddenSuffixes.some((s) => lower.endsWith(s)) ||
    lower.includes('/.env') ||
    lower.includes('/.git')
  ) {
    res.status(404).json({ error: 'Not found.' });
    return;
  }
  next();
}
