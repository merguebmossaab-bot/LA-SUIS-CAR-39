import crypto from 'node:crypto';
import fs from 'node:fs';
import { backup } from 'node:sqlite';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import cron from 'node-cron';
import { ENV } from '../config/env.js';
import { db } from '../db/database.js';
import { sendSecurityAlert } from '../utils/securityAlert.js';

export interface BackupResult {
  filename: string;
  encryptedPath: string;
  bytes: number;
  createdAt: string;
}

function getBackupAesKey(): Buffer {
  return crypto
    .createHash('sha256')
    .update(ENV.BACKUP_ENCRYPTION_KEY, 'utf8')
    .digest();
}

export async function runEncryptedBackupNow(): Promise<BackupResult> {
  fs.mkdirSync(ENV.BACKUP_DIR, { recursive: true });
  const stamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .replace('T', '_')
    .slice(0, 19);
  const plainTmpPath = path.resolve(
    ENV.BACKUP_DIR,
    `tmp-snapshot-${stamp}-${crypto.randomUUID()}.sqlite`
  );
  const encFilename = `la-suisse-backup-${stamp}.enc`;
  const encPath = path.resolve(ENV.BACKUP_DIR, encFilename);

  await backup(db, plainTmpPath);
  try {
    const rawBytes = fs.readFileSync(plainTmpPath);
    const iv = crypto.randomBytes(12);
    const key = getBackupAesKey();
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(rawBytes), cipher.final()]);
    const authTag = cipher.getAuthTag();

    const envelope = JSON.stringify({
      v: 1,
      alg: 'aes-256-gcm',
      iv: iv.toString('base64'),
      tag: authTag.toString('base64'),
      ciphertext: encrypted.toString('base64'),
      createdAt: new Date().toISOString(),
    });
    fs.writeFileSync(encPath, envelope, 'utf8');
  } finally {
    if (fs.existsSync(plainTmpPath)) {
      fs.unlinkSync(plainTmpPath);
    }
  }

  // Prune old backups beyond 30 files
  const allFiles = fs
    .readdirSync(ENV.BACKUP_DIR)
    .filter((f) => f.endsWith('.enc'))
    .sort()
    .reverse();
  for (const stale of allFiles.slice(30)) {
    fs.unlinkSync(path.resolve(ENV.BACKUP_DIR, stale));
  }

  const stat = fs.statSync(encPath);
  const createdAt = new Date().toISOString();

  await sendSecurityAlert({
    type: 'BACKUP_COMPLETED',
    severity: 'info',
    ip: '127.0.0.1',
    path: 'cron:daily-backup',
    details: `Encrypted SQLite backup written: ${encFilename} (${stat.size} bytes).`,
  });

  return {
    filename: encFilename,
    encryptedPath: encPath,
    bytes: stat.size,
    createdAt,
  };
}

export function startDailyBackupScheduler(): void {
  // Run daily at 03:00 AM server local time
  cron.schedule('0 3 * * *', () => {
    void runEncryptedBackupNow().catch((err) => {
      process.stderr.write(
        `[BACKUP_ERROR] ${err instanceof Error ? err.message : 'Unknown error'}\n`
      );
    });
  });
}

// Allow standalone CLI execution via `npm run backup:run`
const isEntrypoint =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  runEncryptedBackupNow()
    .then((res) => {
      process.stdout.write(`ENCRYPTED_BACKUP_OK ${JSON.stringify(res)}\n`);
      process.exit(0);
    })
    .catch((err) => {
      process.stderr.write(`ENCRYPTED_BACKUP_FAIL ${String(err)}\n`);
      process.exit(1);
    });
}
