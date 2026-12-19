import { createApp } from './app.js';
import { ENV } from './config/env.js';
import { startDailyBackupScheduler } from './scripts/backup.js';

const app = createApp();
startDailyBackupScheduler();

app.listen(ENV.PORT, ENV.HOST, () => {
  process.stdout.write(
    `[LaSuisseServer] Hardened backend listening on http://${ENV.HOST}:${ENV.PORT} (env=${ENV.NODE_ENV})\n`
  );
});
