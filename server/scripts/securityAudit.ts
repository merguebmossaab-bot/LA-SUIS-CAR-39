import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import speakeasy from 'speakeasy';

const projectRoot = process.cwd();
dotenv.config({ path: path.resolve(projectRoot, 'server', '.env') });

// Guard: isolate audit artifacts into temporary directory so real showroom DB & lockout are never altered
const auditTmpDir = path.resolve(projectRoot, 'server', '.audit_tmp');
fs.rmSync(auditTmpDir, { recursive: true, force: true });
fs.mkdirSync(auditTmpDir, { recursive: true });

process.env.NODE_ENV = 'development';
process.env.HOST = '127.0.0.1';
process.env.TURSO_DATABASE_URL = pathToFileURL(
  path.resolve(auditTmpDir, 'audit.db')
).href;
process.env.TURSO_AUTH_TOKEN = 'audit-local-token';
process.env.CLOUDINARY_CLOUD_NAME = 'audit-cloud';
process.env.CLOUDINARY_API_KEY = 'audit-api-key';
process.env.CLOUDINARY_API_SECRET = 'audit-api-secret';
process.env.BACKUP_DIR = path.resolve(auditTmpDir, 'backups');
process.env.JWT_SECRET =
  process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
process.env.BACKUP_ENCRYPTION_KEY =
  process.env.BACKUP_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
process.env.ADMIN_INITIAL_EMAIL =
  process.env.ADMIN_INITIAL_EMAIL || 'admin@lasuisse.local';
process.env.ADMIN_INITIAL_PASSWORD =
  process.env.ADMIN_INITIAL_PASSWORD || 'LaSuisseAudit#2026!';

interface AuditCheckResult {
  id: number;
  name: string;
  passed: boolean;
  details: string;
}

class CookieJar {
  private map = new Map<string, string>();
  public lastRawSetCookies: string[] = [];

  absorb(headers: Headers) {
    const rawList =
      typeof (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie ===
      'function'
        ? (headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
        : [];
    this.lastRawSetCookies = rawList;
    for (const entry of rawList) {
      const firstPart = entry.split(';')[0];
      const eqIdx = firstPart.indexOf('=');
      if (eqIdx === -1) continue;
      const k = firstPart.slice(0, eqIdx).trim();
      const v = firstPart.slice(eqIdx + 1).trim();
      if (!v) {
        this.map.delete(k);
      } else {
        this.map.set(k, v);
      }
    }
  }

  headerString(): string {
    return Array.from(this.map.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  get(name: string): string | undefined {
    return this.map.get(name);
  }
}

function buildMinimalJpegWithExif(): Buffer {
  const soi = Buffer.from([0xff, 0xd8]);
  // APP0 JFIF
  const app0 = Buffer.from([
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00,
    0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
  ]);
  // Synthetic APP1 EXIF segment carrying sensitive marker text to confirm stripping
  const exifPayload = Buffer.from('Exif\0\0SECRET_GPS_CAMERA_DATA_XYZ');
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(exifPayload.length + 2, 0);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), app1Len, exifPayload]);

  // Minimal SOF0 frame + SOS + EOI bytes
  const sof0 = Buffer.from([
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11,
    0x00,
  ]);
  const sos = Buffer.from([
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x7f, 0xff,
    0xd9,
  ]);
  return Buffer.concat([soi, app0, app1, sof0, sos]);
}

async function runSecurityAudit() {
  const portServer = http.createServer();
  await new Promise<void>((resolve) =>
    portServer.listen(0, '127.0.0.1', () => resolve())
  );
  const assignedPort = (portServer.address() as { port: number }).port;
  await new Promise<void>((resolve) => portServer.close(() => resolve()));

  const baseUrl = `http://localhost:${assignedPort}`;
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(baseUrl)) {
    throw new Error('Refusing security audit against non-local target.');
  }

  process.env.ALLOWED_ORIGIN = baseUrl;

  const { createApp } = await import('../app.js');
  const { db, initDatabase, closeDatabase } = await import('../db/database.js');
  const { setResetDeliveryHookForTest } = await import('../routes/auth.js');
  const { setCloudinaryUploadHookForTest } = await import('../utils/upload.js');
  const { ENV } = await import('../config/env.js');

  await initDatabase();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) =>
    server.listen(assignedPort, '127.0.0.1', () => resolve())
  );

  const results: AuditCheckResult[] = [];
  let checkId = 1;
  const record = (name: string, passed: boolean, details: string) => {
    results.push({ id: checkId++, name, passed, details });
  };

  try {
    const jar = new CookieJar();

    const refreshCsrf = async (targetJar = jar): Promise<string> => {
      const res = await fetch(`${baseUrl}/api/auth/csrf`, {
        headers: targetJar.headerString()
          ? { Cookie: targetJar.headerString() }
          : undefined,
      });
      targetJar.absorb(res.headers);
      const body = (await res.json()) as { csrfToken: string };
      return body.csrfToken;
    };

    const csrfToken = await refreshCsrf();

    // 1. Security Headers Verification
    const hdrRes = await fetch(`${baseUrl}/api/public/bootstrap`);
    const csp = hdrRes.headers.get('content-security-policy') || '';
    const hsts = hdrRes.headers.get('strict-transport-security') || '';
    const xfo = hdrRes.headers.get('x-frame-options') || '';
    const xcto = hdrRes.headers.get('x-content-type-options') || '';
    const refPol = hdrRes.headers.get('referrer-policy') || '';
    const xPowered = hdrRes.headers.get('x-powered-by');
    const headersOk =
      csp.includes("default-src 'self'") &&
      csp.includes("object-src 'none'") &&
      hsts.includes('max-age=31536000') &&
      xfo === 'DENY' &&
      xcto === 'nosniff' &&
      refPol === 'strict-origin-when-cross-origin' &&
      xPowered === null;
    record(
      'Security Headers (CSP, HSTS, XFO, nosniff, Referrer-Policy)',
      headersOk,
      `CSP=${Boolean(csp)}, HSTS=${Boolean(hsts)}, XFO=${xfo}, XCTO=${xcto}`
    );

    // 2. Public vs Private Column Isolation
    const bootJson = (await hdrRes.json()) as {
      vehicles: Array<Record<string, unknown>>;
    };
    const forbiddenFields = [
      'purchasePrice',
      'extraCosts',
      'salePrice',
      'vin',
      'supplierName',
      'buyerName',
      'buyerPhone',
      'internalNotes',
      'dateSold',
      'stockCode',
      'documentStatus',
    ];
    const hasPrivateLeak = bootJson.vehicles.some((v) =>
      forbiddenFields.some((f) => f in v)
    );
    record(
      'Public/Private DB Column Separation (Zero DMS leakage)',
      bootJson.vehicles.length >= 1 && !hasPrivateLeak,
      `Returned ${bootJson.vehicles.length} sanitized public DTOs`
    );

    // 3. Restricted CORS Allowlist Check
    const evilCorsRes = await fetch(`${baseUrl}/api/public/bootstrap`, {
      headers: { Origin: 'https://malicious-attacker.example' },
    });
    const acao = evilCorsRes.headers.get('access-control-allow-origin');
    record(
      'CORS Untrusted Origin Rejected',
      evilCorsRes.status === 403 && acao !== '*',
      `Status=${evilCorsRes.status}, ACAO=${acao ?? 'none'}`
    );

    // 4. Sensitive Path Exposure Check
    const envProbe = await fetch(`${baseUrl}/.env`);
    const serverEnvProbe = await fetch(`${baseUrl}/server/.env`);
    const gitProbe = await fetch(`${baseUrl}/.git/config`);
    const dbProbe = await fetch(`${baseUrl}/server/data/la_suisse.db`);
    const filesBlocked =
      envProbe.status === 404 &&
      serverEnvProbe.status === 404 &&
      gitProbe.status === 404 &&
      dbProbe.status === 404;
    record(
      'Zero Exposed Secrets/Files (.env, .git, DB paths)',
      filesBlocked,
      `Statuses: .env=${envProbe.status}, server/.env=${serverEnvProbe.status}, .git=${gitProbe.status}, db=${dbProbe.status}`
    );

    // 5. Unauthorized & Tampered Session Rejection
    const unauthRes = await fetch(`${baseUrl}/api/admin/vehicles`);
    const forgedRes = await fetch(`${baseUrl}/api/admin/vehicles`, {
      headers: { Cookie: 'lsc_admin_token=eyJhbGciOiJIUzI1NiJ9.forged.sig' },
    });
    record(
      'Unauthorized & Tampered JWT Admin Rejection',
      unauthRes.status === 401 && forgedRes.status === 401,
      `NoCookie=${unauthRes.status}, ForgedJWT=${forgedRes.status}`
    );

    // 6. CSRF Protection Rejection
    const missingCsrfRes = await fetch(`${baseUrl}/api/public/quote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
      },
      body: JSON.stringify({ vehicleId: 'renault-symbol-2019', tradeInValue: 0 }),
    });
    const badCsrfRes = await fetch(`${baseUrl}/api/public/quote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': '0'.repeat(64),
      },
      body: JSON.stringify({ vehicleId: 'renault-symbol-2019', tradeInValue: 0 }),
    });
    record(
      'CSRF Double-Submit Token Enforcement',
      missingCsrfRes.status === 403 && badCsrfRes.status === 403,
      `Missing=${missingCsrfRes.status}, Mismatched=${badCsrfRes.status}`
    );

    // 7. SQL Injection Defense
    const sqliPayloads = [
      "' OR '1'='1",
      "'; DROP TABLE vehicles;--",
      '1 UNION SELECT * FROM admin_users',
    ];
    let allSqliBlocked = true;
    for (const payload of sqliPayloads) {
      const r = await fetch(`${baseUrl}/api/public/contact-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: jar.headerString(),
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ desiredModel: payload }),
      });
      if (r.status !== 400) allSqliBlocked = false;
    }
    const postSqliBootstrap = await fetch(`${baseUrl}/api/public/bootstrap`);
    const postSqliData = (await postSqliBootstrap.json()) as { vehicles: unknown[] };
    record(
      'SQL Injection Payloads Blocked & Parameterized DB Intact',
      allSqliBlocked && postSqliData.vehicles.length >= 8,
      `Blocked=${allSqliBlocked}, RemainingVehicles=${postSqliData.vehicles.length}`
    );

    // 8. XSS Payload Rejection
    const xssPayloads = [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      'javascript:alert(1)',
    ];
    let allXssBlocked = true;
    for (const payload of xssPayloads) {
      const r = await fetch(`${baseUrl}/api/public/contact-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: jar.headerString(),
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ desiredModel: payload }),
      });
      if (r.status !== 400) allXssBlocked = false;
    }
    record(
      'XSS Injection Payloads Blocked',
      allXssBlocked,
      `All 3 XSS payloads returned HTTP 400`
    );

    // 9. Client-Side Price Tampering Defense
    const tamperRes = await fetch(`${baseUrl}/api/public/quote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        vehicleId: 'vw-golf-8-r-line-2023',
        tradeInValue: 1000000,
        clientSubmittedPrice: 1, // Attempted client price spoof!
      }),
    });
    const tamperBody = (await tamperRes.json()) as {
      authoritativePrice: number;
      remainingBalance: number;
    };
    record(
      'Server-Side Authoritative Price Verification',
      tamperRes.status === 200 &&
        tamperBody.authoritativePrice === 6800000 &&
        tamperBody.remainingBalance === 5800000,
      `Spoofed=1 -> AuthoritativePrice=${tamperBody.authoritativePrice}, Balance=${tamperBody.remainingBalance}`
    );

    // 10. Payload Size Cap (50kb limit)
    const bigBody = JSON.stringify({
      desiredModel: 'A'.repeat(70_000),
    });
    const bigRes = await fetch(`${baseUrl}/api/public/contact-request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: bigBody,
    });
    record(
      'Bot Firewall 50KB Payload Cap',
      bigRes.status === 413,
      `Status=${bigRes.status}`
    );

    // 11. Admin Login (Bcrypt Cost>=12), Cookie Flags, & 2FA TOTP Enforcement
    const dbAdminRes = await db.execute({
      sql: 'SELECT password_hash FROM admin_users WHERE email = ?',
      args: [ENV.ADMIN_INITIAL_EMAIL],
    });
    const dbAdmin = dbAdminRes.rows[0] as unknown as { password_hash: string };
    const isBcrypt12 = /^\$2[aby]\$12\$/.test(dbAdmin.password_hash);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        email: ENV.ADMIN_INITIAL_EMAIL,
        password: ENV.ADMIN_INITIAL_PASSWORD,
      }),
    });
    jar.absorb(loginRes.headers);
    const cookieHeaderLine =
      jar.lastRawSetCookies.find((c) => c.startsWith('lsc_admin_token=')) || '';
    const cookieFlagsOk =
      /httponly/i.test(cookieHeaderLine) && /samesite=strict/i.test(cookieHeaderLine);

    // Enable 2FA via TOTP + QR setup
    const setupRes = await fetch(`${baseUrl}/api/auth/2fa/setup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: '{}',
    });
    const setupData = (await setupRes.json()) as {
      qrCodeDataUrl: string;
      manualEntryKey: string;
    };
    const validTotp1 = speakeasy.totp({
      secret: setupData.manualEntryKey,
      encoding: 'base32',
    });
    const confirm2faRes = await fetch(`${baseUrl}/api/auth/2fa/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ totpCode: validTotp1 }),
    });

    // Logout & verify 2FA login challenge works
    await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: '{}',
    });
    const step1Login = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        email: ENV.ADMIN_INITIAL_EMAIL,
        password: ENV.ADMIN_INITIAL_PASSWORD,
      }),
    });
    const step1Data = (await step1Login.json()) as {
      requires2FA?: boolean;
      tempChallengeToken?: string;
    };
    const validTotp2 = speakeasy.totp({
      secret: setupData.manualEntryKey,
      encoding: 'base32',
    });
    const step2Verify = await fetch(`${baseUrl}/api/auth/verify-2fa`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        tempChallengeToken: step1Data.tempChallengeToken,
        totpCode: validTotp2,
      }),
    });
    jar.absorb(step2Verify.headers);
    record(
      'Bcrypt-12 Hashing, HttpOnly SameSite=Strict Cookie & TOTP 2FA Flow',
      isBcrypt12 &&
        cookieFlagsOk &&
        setupData.qrCodeDataUrl.startsWith('data:image/png;base64,') &&
        confirm2faRes.status === 200 &&
        step1Data.requires2FA === true &&
        step2Verify.status === 200,
      `Bcrypt12=${isBcrypt12}, FlagsOK=${cookieFlagsOk}, 2FAVerified=${step2Verify.status}`
    );

    // 12. Strict File Upload Rejection & EXIF Stripping
    const phpForm = new FormData();
    phpForm.append(
      'image',
      new Blob(['<?php system($_GET["c"]); ?>'], { type: 'application/x-php' }),
      'shell.php'
    );
    const phpUpload = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { Cookie: jar.headerString(), 'X-CSRF-Token': csrfToken },
      body: phpForm,
    });

    const svgForm = new FormData();
    svgForm.append(
      'image',
      new Blob(['<svg onload=alert(1)></svg>'], { type: 'image/svg+xml' }),
      'xss.svg'
    );
    const svgUpload = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { Cookie: jar.headerString(), 'X-CSRF-Token': csrfToken },
      body: svgForm,
    });

    const spoofForm = new FormData();
    spoofForm.append(
      'image',
      new Blob(['MZ_NOT_REALLY_A_PNG_EXECUTABLE'], { type: 'image/png' }),
      'malware.png'
    );
    const spoofUpload = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { Cookie: jar.headerString(), 'X-CSRF-Token': csrfToken },
      body: spoofForm,
    });

    const bigImgForm = new FormData();
    const oversizedPng = Buffer.alloc(3_200_000, 0x00);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(oversizedPng);
    bigImgForm.append(
      'image',
      new Blob([oversizedPng], { type: 'image/png' }),
      'huge.png'
    );
    const bigImgUpload = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { Cookie: jar.headerString(), 'X-CSRF-Token': csrfToken },
      body: bigImgForm,
    });

    let capturedUploadedBuf: Buffer = Buffer.alloc(0);
    setCloudinaryUploadHookForTest((buf, _mime, publicId) => {
      capturedUploadedBuf = Buffer.from(buf);
      return `https://res.cloudinary.com/${ENV.CLOUDINARY_CLOUD_NAME}/image/upload/v1/la-suisse-showroom/vehicles/${publicId}.jpg`;
    });
    const validExifJpg = buildMinimalJpegWithExif();
    const validForm = new FormData();
    validForm.append(
      'image',
      new Blob([new Uint8Array(validExifJpg)], { type: 'image/jpeg' }),
      'photo.jpg'
    );
    const validUpload = await fetch(`${baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: { Cookie: jar.headerString(), 'X-CSRF-Token': csrfToken },
      body: validForm,
    });
    setCloudinaryUploadHookForTest(null);
    const validUploadJson = (await validUpload.json()) as { url?: string };
    const isCloudinaryHttpsUrl =
      typeof validUploadJson.url === 'string' &&
      validUploadJson.url.startsWith(
        `https://res.cloudinary.com/${ENV.CLOUDINARY_CLOUD_NAME}/`
      );
    const exifWasStripped =
      capturedUploadedBuf.length > 0 &&
      !capturedUploadedBuf.toString('latin1').includes('SECRET_GPS_CAMERA_DATA_XYZ') &&
      !capturedUploadedBuf.toString('latin1').includes('Exif');

    record(
      'Cloudinary Upload Restrictions (Magic Bytes, Max 3MB, Disallowed Types, EXIF Stripped)',
      phpUpload.status === 400 &&
        svgUpload.status === 400 &&
        spoofUpload.status === 400 &&
        bigImgUpload.status === 413 &&
        validUpload.status === 201 &&
        isCloudinaryHttpsUrl &&
        exifWasStripped,
      `PHP=${phpUpload.status}, SVG=${svgUpload.status}, Spoof=${spoofUpload.status}, >3MB=${bigImgUpload.status}, Valid=${validUpload.status}, CloudinaryURL=${isCloudinaryHttpsUrl}, EXIFStripped=${exifWasStripped}`
    );

    // 13. Single-Use 15-Minute Password Reset Token Lifecycle
    let capturedResetToken = '';
    setResetDeliveryHookForTest((_email, rawToken) => {
      capturedResetToken = rawToken;
    });
    await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ email: ENV.ADMIN_INITIAL_EMAIL }),
    });
    setResetDeliveryHookForTest(null);

    const dbResetRes = await db.execute(
      'SELECT token_hash, expires_at FROM password_reset_tokens LIMIT 1'
    );
    const dbResetRow = dbResetRes.rows[0] as unknown as {
      token_hash: string;
      expires_at: number;
    };
    const expectedSha = crypto
      .createHash('sha256')
      .update(capturedResetToken)
      .digest('hex');

    const resetOkRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        token: capturedResetToken,
        newPassword: 'RotatedStrongPassword#2026',
      }),
    });
    const replayResetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        token: capturedResetToken,
        newPassword: 'SecondTryPassword#2026',
      }),
    });
    record(
      'Self-Expiring SHA-256 Single-Use Password Reset Token',
      Boolean(capturedResetToken) &&
        dbResetRow.token_hash === expectedSha &&
        resetOkRes.status === 200 &&
        replayResetRes.status === 400,
      `HashedInDB=${dbResetRow.token_hash === expectedSha}, Use1=${resetOkRes.status}, Replay=${replayResetRes.status}`
    );

    // 14. Encrypted Daily Backup + Security Logs Check (run while authenticated!)
    const backupRes = await fetch(`${baseUrl}/api/admin/backup/run-now`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: jar.headerString(),
        'X-CSRF-Token': csrfToken,
      },
      body: '{}',
    });
    const backupJson = (await backupRes.json()) as {
      filename: string;
      encryptedPath: string;
    };
    const encEnvelope = JSON.parse(
      fs.readFileSync(backupJson.encryptedPath, 'utf8')
    ) as { iv: string; tag: string; ciphertext: string };
    const decKey = crypto
      .createHash('sha256')
      .update(ENV.BACKUP_ENCRYPTION_KEY, 'utf8')
      .digest();
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      decKey,
      Buffer.from(encEnvelope.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(encEnvelope.tag, 'base64'));
    const decryptedSnapshotJson = Buffer.concat([
      decipher.update(Buffer.from(encEnvelope.ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    const parsedSnapshot = JSON.parse(decryptedSnapshotJson) as {
      format?: string;
      tables?: { vehicles?: unknown[] };
    };
    const isValidTursoSnapshot =
      parsedSnapshot.format === 'la-suisse-turso-snapshot-v1' &&
      Array.isArray(parsedSnapshot.tables?.vehicles) &&
      parsedSnapshot.tables.vehicles.length >= 8;

    const logsRes = await fetch(`${baseUrl}/api/admin/security-logs`, {
      headers: { Cookie: jar.headerString() },
    });
    const logsJson = (await logsRes.json()) as {
      logs: Array<{ event_type: string }>;
    };
    const recordedTypes = new Set(logsJson.logs.map((l) => l.event_type));
    const alertsOk =
      recordedTypes.has('UNAUTHORIZED_ADMIN_ACCESS') &&
      recordedTypes.has('CSRF_VIOLATION') &&
      recordedTypes.has('SQLI_XSS_ATTEMPT') &&
      recordedTypes.has('PRICE_TAMPERING_ATTEMPT') &&
      recordedTypes.has('INVALID_FILE_UPLOAD');
    record(
      'AES-256-GCM Encrypted Turso Snapshot Backup & Real-Time Security Alert Trail',
      backupRes.status === 200 && isValidTursoSnapshot && alertsOk,
      `TursoSnapshotOK=${isValidTursoSnapshot}, AlertTypesCaptured=${recordedTypes.size}`
    );

    // 15. Brute-Force Rate Limiting (5 failed attempts -> 429 Too Many Requests)
    const bfStatuses: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      const bfRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: jar.headerString(),
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          email: ENV.ADMIN_INITIAL_EMAIL,
          password: 'WrongPasswordAttempt!',
        }),
      });
      bfStatuses.push(bfRes.status);
    }
    record(
      'Brute-Force Rate Limiting on /api/auth/login (5 attempts/15m)',
      bfStatuses[5] === 429 && bfStatuses.includes(423),
      `Statuses=${bfStatuses.join(',')}`
    );

    // Output structured Red-Team Security Audit Report
    process.stdout.write('\n======================================================================\n');
    process.stdout.write('  LA SUISSE AUTOMOBILES — AUTOMATED RED-TEAM SECURITY AUDIT REPORT\n');
    process.stdout.write('======================================================================\n');
    for (const r of results) {
      const tag = r.passed ? 'PASS' : 'FAIL';
      process.stdout.write(
        `[${tag}] #${String(r.id).padStart(2, '0')} ${r.name}\n       ${r.details}\n`
      );
    }
    const passCount = results.filter((r) => r.passed).length;
    process.stdout.write('----------------------------------------------------------------------\n');
    process.stdout.write(`SUMMARY: ${passCount}/${results.length} checks PASSED\n`);
    process.stdout.write('======================================================================\n\n');

    if (passCount !== results.length) {
      process.exitCode = 1;
    }
  } finally {
    await new Promise((r) => setTimeout(r, 150));
    await new Promise<void>((resolve) => server.close(() => resolve()));
    closeDatabase();
    await new Promise((r) => setTimeout(r, 100));
    try {
      fs.rmSync(auditTmpDir, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
    } catch {
      // Ignore transient Windows handle release delay on temp folder cleanup
    }
  }
}

runSecurityAudit().catch((err) => {
  process.stderr.write(`SECURITY_AUDIT_FATAL ${String(err)}\n`);
  process.exit(1);
});
