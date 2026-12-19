import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import { ENV } from './config/env.js';
import { initDatabase } from './db/database.js';
import {
  blockSensitivePaths,
  botFirewallAndPayloadGuard,
  corsMiddleware,
  forceHttpsAndHsts,
  globalApiLimiter,
  helmetMiddleware,
  requireCsrf,
} from './middleware/security.js';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import publicRouter from './routes/public.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Lightweight liveness probe for Render/Railway (no data, registered before any middleware)
  app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  // Layer 1: Path blocking, HTTPS/HSTS, Helmet security headers, and strict CORS
  app.use(blockSensitivePaths);
  app.use(forceHttpsAndHsts);
  app.use(helmetMiddleware);
  app.use(corsMiddleware);

  // Layer 2: Cookies, strict JSON/urlencoded 50kb payload cap, rate limits & bot firewall
  app.use(cookieParser());
  app.use(express.json({ limit: '50kb' }));
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));
  app.use('/api', globalApiLimiter);
  app.use('/api', botFirewallAndPayloadGuard);

  // Layer 3: Strict CSRF double-submit verification on all state-changing API calls
  app.use('/api', requireCsrf);

  // Layer 4: Ensure Turso tables exist before handling API traffic, then route
  app.use('/api', async (_req, _res, next) => {
    try {
      await initDatabase();
      next();
    } catch (err) {
      next(err);
    }
  });
  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/admin', adminRouter);

  // Layer 5: Static built frontend bundle (when dist/ exists; images live on Cloudinary)
  const distDir = path.resolve(ENV.PROJECT_ROOT, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { dotfiles: 'deny', index: 'index.html' }));
    app.get('/{*path}', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        next();
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  // Layer 6: Generic production-safe error handler (never expose SQL or stack traces)
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const isPayloadTooLarge =
        (err as { type?: string })?.type === 'entity.too.large';
      if (isPayloadTooLarge) {
        res.status(413).json({ error: 'Request payload exceeds 50kb limit.' });
        return;
      }
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: ENV.IS_PROD
          ? 'An unexpected security or server error occurred.'
          : (err instanceof Error ? err.message : 'Server error.'),
      });
    }
  );

  return app;
}
