import { createApp } from './app.js';
import { ENV } from './config/env.js';
import { initDatabase } from './db/database.js';
import { startDailyBackupScheduler } from './scripts/backup.js';

async function bootstrap() {
  await initDatabase();

  const app = createApp();
  startDailyBackupScheduler();

  app.listen(ENV.PORT, ENV.HOST, () => {
    process.stdout.write(
      `[LaSuisseServer] Hardened backend listening on http://${ENV.HOST}:${ENV.PORT} (env=${ENV.NODE_ENV})\n`
    );
  });
}

bootstrap().catch((err) => {
  process.stderr.write(
    `[LaSuisseServer] Failed to initialize Turso database or HTTP server: ${
      err instanceof Error ? err.message : String(err)
    }\n`
  );
  process.exit(1);
});
