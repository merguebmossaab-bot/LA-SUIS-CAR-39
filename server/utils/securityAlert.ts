import { ENV } from '../config/env.js';
import { insertSecurityLog } from '../db/database.js';

export type SecurityAlertType =
  | 'FAILED_LOGIN'
  | 'BRUTE_FORCE_LOCKOUT'
  | 'SQLI_XSS_ATTEMPT'
  | 'INVALID_FILE_UPLOAD'
  | 'UNAUTHORIZED_ADMIN_ACCESS'
  | 'CSRF_VIOLATION'
  | 'PRICE_TAMPERING_ATTEMPT'
  | 'CORS_VIOLATION'
  | 'ADMIN_2FA_ENABLED'
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_CHANGED'
  | 'BACKUP_COMPLETED';

export interface SecurityAlertPayload {
  type: SecurityAlertType;
  severity: 'info' | 'warning' | 'critical';
  ip: string;
  path: string;
  details: string;
}

const lastOutboundHooks: Array<() => void> = [];
export function registerAlertHook(fn: () => void): void {
  lastOutboundHooks.push(fn);
}

/**
 * Logs security events into Turso `security_logs` and dispatches real-time
 * webhook/Telegram notifications when configured in server/.env.
 */
export async function sendSecurityAlert(
  payload: SecurityAlertPayload
): Promise<void> {
  const row = await insertSecurityLog({
    event_type: payload.type,
    severity: payload.severity,
    ip: payload.ip || 'unknown',
    path: payload.path || 'unknown',
    details: payload.details.slice(0, 500),
  }).catch(() => ({
    id: 'sec-fallback',
    event_type: payload.type,
    severity: payload.severity,
    ip: payload.ip || 'unknown',
    path: payload.path || 'unknown',
    details: payload.details.slice(0, 500),
    created_at: new Date().toISOString(),
  }));

  if (payload.severity === 'critical' || payload.severity === 'warning') {
    process.stderr.write(
      `[SECURITY_ALERT] ${row.created_at} [${payload.severity.toUpperCase()}] ${payload.type} ip=${row.ip} path=${row.path} :: ${row.details}\n`
    );
  }

  for (const hook of lastOutboundHooks) {
    try {
      hook();
    } catch {
      // Never block app on local hooks
    }
  }

  const textSummary = `🚨 La Suisse DMS Alert [${payload.severity.toUpperCase()}]\nEvent: ${payload.type}\nIP: ${row.ip}\nPath: ${row.path}\nDetails: ${row.details}\nTime: ${row.created_at}`;

  if (ENV.ALERT_WEBHOOK_URL) {
    fetch(ENV.ALERT_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: textSummary,
        event: row,
      }),
    }).catch(() => {
      // Fail quietly so alert delivery latency never crashes requests
    });
  }

  if (ENV.TELEGRAM_BOT_TOKEN && ENV.TELEGRAM_CHAT_ID) {
    const tgUrl = `https://api.telegram.org/bot${encodeURIComponent(
      ENV.TELEGRAM_BOT_TOKEN
    )}/sendMessage`;
    fetch(tgUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: ENV.TELEGRAM_CHAT_ID,
        text: textSummary,
      }),
    }).catch(() => {
      // Ignore transient network errors
    });
  }
}
