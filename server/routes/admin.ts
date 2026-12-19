import { Router } from 'express';
import { MulterError } from 'multer';
import {
  deleteVehicleAdmin,
  getPrivateVehiclesAdmin,
  getRecentSecurityLogs,
  getShowroomConfig,
  replaceAllVehiclesAdmin,
  saveShowroomSettingKey,
  seedInitialVehiclesToDb,
  upsertVehicleAdmin,
} from '../db/database.js';
import { getClientIp, requireAdminAuth } from '../middleware/security.js';
import { runEncryptedBackupNow } from '../scripts/backup.js';
import { sendSecurityAlert } from '../utils/securityAlert.js';
import {
  storeSanitizedImageUpload,
  uploadMiddleware,
} from '../utils/upload.js';
import {
  backupImportSchema,
  markSoldSchema,
  settingsUpdateSchema,
  vehicleStatusSchema,
  vehicleUpsertSchema,
} from '../validation/schemas.js';

const router = Router();

router.use(requireAdminAuth);

router.get('/vehicles', (_req, res) => {
  const vehicles = getPrivateVehiclesAdmin();
  res.json({ vehicles });
});

router.post('/vehicles', (req, res) => {
  const parsed = vehicleUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed for vehicle payload.' });
    return;
  }
  const v = parsed.data;
  upsertVehicleAdmin({
    ...v,
    videoUrl: v.videoUrl || undefined,
  });
  res.status(201).json({ ok: true, vehicles: getPrivateVehiclesAdmin() });
});

router.put('/vehicles/:id', (req, res) => {
  const parsed = vehicleUpsertSchema.safeParse({
    ...req.body,
    id: req.params.id,
  });
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed for vehicle update.' });
    return;
  }
  const v = parsed.data;
  upsertVehicleAdmin({
    ...v,
    videoUrl: v.videoUrl || undefined,
  });
  res.json({ ok: true, vehicles: getPrivateVehiclesAdmin() });
});

router.patch('/vehicles/:id/status', (req, res) => {
  const parsed = vehicleStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid vehicle status value.' });
    return;
  }
  const existing = getPrivateVehiclesAdmin().find((v) => v.id === req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Vehicle not found.' });
    return;
  }
  upsertVehicleAdmin({
    ...existing,
    status: parsed.data.status,
    ...(parsed.data.status !== 'sold'
      ? { dateSold: undefined, salePrice: undefined }
      : {}),
  });
  res.json({ ok: true, vehicles: getPrivateVehiclesAdmin() });
});

router.post('/vehicles/:id/sell', (req, res) => {
  const parsed = markSoldSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid sale completion data.' });
    return;
  }
  const existing = getPrivateVehiclesAdmin().find((v) => v.id === req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Vehicle not found.' });
    return;
  }
  upsertVehicleAdmin({
    ...existing,
    status: 'sold',
    salePrice: parsed.data.salePrice,
    buyerName: parsed.data.buyerName,
    buyerPhone: parsed.data.buyerPhone,
    dateSold: parsed.data.dateSold,
  });
  res.json({ ok: true, vehicles: getPrivateVehiclesAdmin() });
});

router.delete('/vehicles/:id', (req, res) => {
  const removed = deleteVehicleAdmin(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Vehicle not found.' });
    return;
  }
  res.json({ ok: true, vehicles: getPrivateVehiclesAdmin() });
});

router.post('/upload', (req, res) => {
  uploadMiddleware.single('image')(req, res, (err) => {
    const ip = getClientIp(req);
    if (err) {
      void sendSecurityAlert({
        type: 'INVALID_FILE_UPLOAD',
        severity: 'warning',
        ip,
        path: req.originalUrl,
        details: `Blocked file upload (${err instanceof MulterError ? err.code : err.message}).`,
      });
      const status =
        err instanceof MulterError && err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      res.status(status).json({
        error:
          status === 413
            ? 'File exceeds maximum 3MB upload limit.'
            : 'Only valid JPEG, PNG, or WebP images are allowed.',
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'Image file is required.' });
      return;
    }

    const stored = storeSanitizedImageUpload(
      req.file.buffer,
      req.file.mimetype
    );
    if (!stored.ok) {
      void sendSecurityAlert({
        type: 'INVALID_FILE_UPLOAD',
        severity: 'critical',
        ip,
        path: req.originalUrl,
        details: `Upload rejected on deep verification: ${stored.reason}`,
      });
      res.status(400).json({
        error: 'Uploaded file failed image signature verification.',
      });
      return;
    }

    res.status(201).json({
      ok: true,
      url: stored.publicPath,
      filename: stored.filename,
    });
  });
});

router.put('/settings', (req, res) => {
  const parsed = settingsUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings update payload.' });
    return;
  }
  if (parsed.data.visibility) {
    saveShowroomSettingKey('visibility', parsed.data.visibility);
  }
  if (parsed.data.socialLinks) {
    saveShowroomSettingKey('social_links', parsed.data.socialLinks);
  }
  if (parsed.data.contactPhones) {
    saveShowroomSettingKey('contact_phones', parsed.data.contactPhones);
  }
  res.json({ ok: true, config: getShowroomConfig() });
});

router.post('/backup/import', (req, res) => {
  const parsed = backupImportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Backup JSON failed server schema validation.' });
    return;
  }

  replaceAllVehiclesAdmin(
    parsed.data.vehicles.map((v) => ({
      ...v,
      videoUrl: v.videoUrl || undefined,
    }))
  );
  if (parsed.data.socialLinks) {
    saveShowroomSettingKey('social_links', parsed.data.socialLinks);
  }
  if (parsed.data.showroomSettings) {
    saveShowroomSettingKey('visibility', parsed.data.showroomSettings);
  }
  if (parsed.data.contactPhones) {
    saveShowroomSettingKey('contact_phones', parsed.data.contactPhones);
  }

  res.json({
    ok: true,
    vehicles: getPrivateVehiclesAdmin(),
    config: getShowroomConfig(),
  });
});

router.post('/reset-defaults', (_req, res) => {
  replaceAllVehiclesAdmin([]);
  seedInitialVehiclesToDb();
  res.json({ ok: true, vehicles: getPrivateVehiclesAdmin() });
});

router.post('/backup/run-now', async (_req, res) => {
  const info = await runEncryptedBackupNow();
  res.json({ ok: true, ...info });
});

router.get('/security-logs', (_req, res) => {
  res.json({ logs: getRecentSecurityLogs(50) });
});

export default router;
