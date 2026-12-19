import path from 'node:path';
import dotenv from 'dotenv';

const projectRoot = process.cwd();
dotenv.config({ path: path.resolve(projectRoot, 'server', '.env') });

function requireEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

const allowedOriginRaw =
  process.env.ALLOWED_ORIGIN ||
  'http://127.0.0.1:4000,http://127.0.0.1:4173,http://localhost:5173';

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PROD: process.env.NODE_ENV === 'production',
  PORT: Number(process.env.PORT) || 4000,
  HOST: process.env.HOST || '127.0.0.1',
  ALLOWED_ORIGINS: allowedOriginRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  JWT_SECRET: requireEnv('JWT_SECRET'),
  BACKUP_ENCRYPTION_KEY: requireEnv('BACKUP_ENCRYPTION_KEY'),
  ADMIN_INITIAL_EMAIL: requireEnv('ADMIN_INITIAL_EMAIL').toLowerCase(),
  ADMIN_INITIAL_PASSWORD: requireEnv('ADMIN_INITIAL_PASSWORD'),
  DB_PATH: path.resolve(
    projectRoot,
    process.env.DB_PATH || './server/data/la_suisse.db'
  ),
  UPLOAD_DIR: path.resolve(
    projectRoot,
    process.env.UPLOAD_DIR || './server/uploads_private'
  ),
  BACKUP_DIR: path.resolve(
    projectRoot,
    process.env.BACKUP_DIR || './server/backups'
  ),
  ALERT_WEBHOOK_URL: process.env.ALERT_WEBHOOK_URL?.trim() || '',
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN?.trim() || '',
  TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID?.trim() || '',
  PROJECT_ROOT: projectRoot,
} as const;
