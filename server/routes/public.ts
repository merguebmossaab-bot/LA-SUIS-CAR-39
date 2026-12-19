import { Router } from 'express';
import {
  getPublicVehicleById,
  getPublicVehicles,
  getShowroomConfig,
  recordContactInquiry,
  recordQuoteInquiry,
} from '../db/database.js';
import { getClientIp, publicFormLimiter } from '../middleware/security.js';
import { sendSecurityAlert } from '../utils/securityAlert.js';
import {
  contactRequestSchema,
  quoteRequestSchema,
} from '../validation/schemas.js';

const router = Router();

router.get('/bootstrap', async (_req, res) => {
  const [allPublic, config] = await Promise.all([
    getPublicVehicles(),
    getShowroomConfig(),
  ]);

  const visibleVehicles = allPublic.filter((v) => {
    if (v.status === 'sold' && !config.visibility.showSoldOnPublic) {
      return false;
    }
    if (
      v.status === 'maintenance' &&
      !config.visibility.showMaintenanceOnPublic
    ) {
      return false;
    }
    return true;
  });

  res.json({
    vehicles: visibleVehicles,
    showroomSettings: config.visibility,
    socialLinks: config.socialLinks,
    contactPhones: config.contactPhones,
  });
});

/**
 * Authoritative Server-Side Price & Trade-In Balance Calculation (Control #9).
 * Client prices/totals/discounts are never trusted; DB price is authoritative.
 */
router.post('/quote', publicFormLimiter, async (req, res) => {
  const parsed = quoteRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quote calculation request.' });
    return;
  }

  const { vehicleId, tradeInValue, wilayaCode, clientNote, clientSubmittedPrice } =
    parsed.data;
  const ip = getClientIp(req);

  const vehicle = await getPublicVehicleById(vehicleId);
  if (!vehicle) {
    res.status(404).json({ error: 'Vehicle not found.' });
    return;
  }

  // Detect and alert on client-side price tampering attempts
  if (
    typeof clientSubmittedPrice === 'number' &&
    Math.round(clientSubmittedPrice) !== Math.round(vehicle.price)
  ) {
    void sendSecurityAlert({
      type: 'PRICE_TAMPERING_ATTEMPT',
      severity: 'critical',
      ip,
      path: req.originalUrl,
      details: `Client sent spoofed price=${clientSubmittedPrice} for ${vehicle.id}; authoritative DB price=${vehicle.price}.`,
    });
  }

  const authoritativePrice = vehicle.price;
  const safeTradeIn = Math.max(0, Math.round(tradeInValue));
  const remainingBalance = authoritativePrice - safeTradeIn;

  const inquiryId = await recordQuoteInquiry({
    vehicleId: vehicle.id,
    authoritativePrice,
    tradeInValue: safeTradeIn,
    remainingBalance,
    wilayaCode,
    clientNote,
    ip,
  });

  res.json({
    ok: true,
    inquiryId,
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    vehicleYear: vehicle.year,
    authoritativePrice,
    tradeInValue: safeTradeIn,
    remainingBalance,
  });
});

router.post('/contact-request', publicFormLimiter, async (req, res) => {
  const parsed = contactRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid vehicle request submission.' });
    return;
  }

  const inquiryId = await recordContactInquiry({
    desiredModel: parsed.data.desiredModel,
    budget: parsed.data.budget,
    wilayaCode: parsed.data.wilayaCode,
    clientNote: parsed.data.clientNote,
    ip: getClientIp(req),
  });

  res.status(201).json({ ok: true, inquiryId });
});

export default router;
