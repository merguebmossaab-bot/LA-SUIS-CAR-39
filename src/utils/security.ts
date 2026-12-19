import type {
  ContactPhone,
  DocumentStatus,
  FuelType,
  ShowroomSettings,
  SocialLinks,
  TransmissionType,
  Vehicle,
  VehicleOrigin,
  VehicleStatus,
  VehicleType,
} from '../types/vehicle';

export const DEFAULT_SAFE_VEHICLE_IMAGE =
  'https://images.unsplash.com/photo-1605475300127-0a31e8273bc2?auto=format&fit=crop&w=1200&q=85';

export const MAX_BACKUP_JSON_BYTES = 5 * 1024 * 1024;
export const MAX_BACKUP_VEHICLES = 500;

const DATA_IMAGE_REGEX =
  /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_RELATIVE_PATH_REGEX = /^\/(?!\/)[^\s\\<>"]*$/;

const VALID_VEHICLE_TYPES = new Set<VehicleType>([
  'car',
  'utility',
  'truck',
  'suv',
]);
const VALID_ORIGINS = new Set<VehicleOrigin>(['chinese', 'european', 'asian']);
const VALID_TRANSMISSIONS = new Set<TransmissionType>(['automatic', 'manual']);
const VALID_FUELS = new Set<FuelType>(['petrol', 'diesel', 'hybrid']);
const VALID_STATUSES = new Set<VehicleStatus>([
  'available',
  'reserved',
  'sold',
  'maintenance',
  'new',
]);
const VALID_DOC_STATUSES = new Set<DocumentStatus>([
  'carte_grise_ready',
  'grey_card_pending',
  'customs_cleared',
  'new_registration',
]);

function hasControlChars(str: string): boolean {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

/**
 * Validates URLs for vehicle photos or general media:
 * Strictly allows ONLY https:// URLs, safe local /... paths, or
 * valid data:image/(png|jpeg|webp);base64,... images.
 */
export function sanitizeImageUrl(raw: string | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 3_500_000 || hasControlChars(trimmed)) {
    return '';
  }

  if (DATA_IMAGE_REGEX.test(trimmed)) {
    return trimmed;
  }

  if (SAFE_RELATIVE_PATH_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

/**
 * Validates external clickable URLs (videoUrl, social links):
 * Strictly allows ONLY https:// URLs or safe local /... paths.
 * Blocks javascript:, data:, vbscript:, file:, and http:.
 */
export function sanitizeExternalUrl(raw: string | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || hasControlChars(trimmed)) {
    return '';
  }

  if (SAFE_RELATIVE_PATH_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

export function isValidOptionalUrl(
  raw: string | undefined,
  kind: 'image' | 'external'
): boolean {
  if (!raw || raw.trim() === '') return true;
  return kind === 'image'
    ? sanitizeImageUrl(raw) !== ''
    : sanitizeExternalUrl(raw) !== '';
}

/**
 * Neutralizes CSV/Excel formula injection (OWASP CSV Injection defense).
 * Any cell beginning with =, +, -, @, \t, or \r is safely prefixed with `'`.
 */
export function sanitizeCsvCell(val: string | number | undefined): string {
  const str = String(val ?? '').replace(/\0/g, '');
  const formulaRisk = /^[=+\-@\t\r]/.test(str) || /^\s+[=+\-@]/.test(str);
  const safe = formulaRisk ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function asBoundedString(
  val: unknown,
  maxLen: number,
  fallback = ''
): string | null {
  if (val === undefined || val === null) return fallback;
  if (typeof val !== 'string') return null;
  const cleaned = val.trim();
  if (cleaned.length > maxLen) return null;
  return cleaned;
}

function asFiniteNonNegative(val: unknown, fallback = 0): number | null {
  if (val === undefined || val === null) return fallback;
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
    return null;
  }
  return val;
}

export interface ValidatedBackupData {
  vehicles: Vehicle[];
  socialLinks?: SocialLinks;
  showroomSettings?: ShowroomSettings;
  contactPhones?: ContactPhone[];
}

export function validateBackupPayload(
  rawText: string
): { ok: true; data: ValidatedBackupData } | { ok: false } {
  if (
    !rawText ||
    typeof rawText !== 'string' ||
    rawText.length > MAX_BACKUP_JSON_BYTES
  ) {
    return { ok: false };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false };
  }

  const rootObj = parsed as Record<string, unknown>;
  const rawVehicles: unknown = Array.isArray(parsed)
    ? parsed
    : rootObj.vehicles;

  if (
    !Array.isArray(rawVehicles) ||
    rawVehicles.length === 0 ||
    rawVehicles.length > MAX_BACKUP_VEHICLES
  ) {
    return { ok: false };
  }

  const validatedVehicles: Vehicle[] = [];
  for (let i = 0; i < rawVehicles.length; i += 1) {
    const item = rawVehicles[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false };
    }
    const v = item as Record<string, unknown>;

    const id = asBoundedString(v.id, 80, `vehicle-${i + 1}`);
    const name = asBoundedString(v.name, 160);
    const stockCode = asBoundedString(
      v.stockCode,
      40,
      `LSC-2026-${String(i + 1).padStart(3, '0')}`
    );
    const engine = asBoundedString(v.engine, 80, '1.6L');
    const color = asBoundedString(v.color, 80, 'أبيض / Blanc');
    const notesAr = asBoundedString(v.notesAr, 2000, '');
    const notesFr = asBoundedString(v.notesFr, 2000, '');
    const vin = asBoundedString(v.vin, 40, '');
    const supplierName = asBoundedString(v.supplierName, 160, '');
    const dateAdded = asBoundedString(v.dateAdded, 30, '2026-12-01');
    const dateSold =
      v.dateSold === undefined ? undefined : asBoundedString(v.dateSold, 30);
    const internalNotes = asBoundedString(v.internalNotes, 4000, '');
    const buyerName =
      v.buyerName === undefined ? undefined : asBoundedString(v.buyerName, 160);
    const buyerPhone =
      v.buyerPhone === undefined
        ? undefined
        : asBoundedString(v.buyerPhone, 40);

    if (
      !id ||
      !name ||
      stockCode === null ||
      engine === null ||
      color === null ||
      notesAr === null ||
      notesFr === null ||
      vin === null ||
      supplierName === null ||
      dateAdded === null ||
      dateSold === null ||
      internalNotes === null ||
      buyerName === null ||
      buyerPhone === null
    ) {
      return { ok: false };
    }

    const year = Number(v.year);
    if (!Number.isInteger(year) || year < 1960 || year > 2035) {
      return { ok: false };
    }

    const price = asFiniteNonNegative(v.price);
    const mileage = asFiniteNonNegative(v.mileage, 0);
    const purchasePrice = asFiniteNonNegative(v.purchasePrice, 0);
    const extraCosts = asFiniteNonNegative(v.extraCosts, 0);
    const salePrice =
      v.salePrice === undefined
        ? undefined
        : asFiniteNonNegative(v.salePrice);

    if (
      price === null ||
      mileage === null ||
      purchasePrice === null ||
      extraCosts === null ||
      salePrice === null
    ) {
      return { ok: false };
    }

    const vehicleType = v.vehicleType as VehicleType;
    const origin = v.origin as VehicleOrigin;
    const transmission = v.transmission as TransmissionType;
    const fuel = v.fuel as FuelType;
    const status = v.status as VehicleStatus;
    const documentStatus =
      (v.documentStatus as DocumentStatus) || 'carte_grise_ready';

    if (
      !VALID_VEHICLE_TYPES.has(vehicleType) ||
      !VALID_ORIGINS.has(origin) ||
      !VALID_TRANSMISSIONS.has(transmission) ||
      !VALID_FUELS.has(fuel) ||
      !VALID_STATUSES.has(status) ||
      !VALID_DOC_STATUSES.has(documentStatus)
    ) {
      return { ok: false };
    }

    const rawImage = typeof v.image === 'string' ? v.image.trim() : '';
    const safeImage = rawImage
      ? sanitizeImageUrl(rawImage)
      : DEFAULT_SAFE_VEHICLE_IMAGE;
    if (rawImage && !safeImage) {
      return { ok: false };
    }

    let safeVideo: string | undefined;
    if (typeof v.videoUrl === 'string' && v.videoUrl.trim() !== '') {
      safeVideo = sanitizeExternalUrl(v.videoUrl);
      if (!safeVideo) {
        return { ok: false };
      }
    } else if (v.videoUrl !== undefined && v.videoUrl !== null) {
      return { ok: false };
    }

    validatedVehicles.push({
      id,
      stockCode,
      name,
      year,
      price,
      vehicleType,
      origin,
      transmission,
      fuel,
      mileage,
      engine: engine || '1.6L',
      color: color || 'أبيض / Blanc',
      status,
      documentStatus,
      image: safeImage || DEFAULT_SAFE_VEHICLE_IMAGE,
      videoUrl: safeVideo,
      notesAr,
      notesFr,
      vin,
      purchasePrice,
      extraCosts,
      salePrice: salePrice ?? undefined,
      supplierName,
      dateAdded: dateAdded || '2026-12-01',
      dateSold: dateSold || undefined,
      internalNotes,
      buyerName: buyerName || undefined,
      buyerPhone: buyerPhone || undefined,
    });
  }

  let validatedSocialLinks: SocialLinks | undefined;
  if (!Array.isArray(parsed) && rootObj.socialLinks !== undefined) {
    if (
      !rootObj.socialLinks ||
      typeof rootObj.socialLinks !== 'object' ||
      Array.isArray(rootObj.socialLinks)
    ) {
      return { ok: false };
    }
    const s = rootObj.socialLinks as Record<string, unknown>;
    const keys: Array<keyof SocialLinks> = [
      'facebook',
      'instagram',
      'tiktok',
      'youtube',
    ];
    const nextSocial: SocialLinks = {
      facebook: '',
      instagram: '',
      tiktok: '',
      youtube: '',
    };
    for (const k of keys) {
      const val = s[k];
      if (val === undefined) continue;
      if (typeof val !== 'string' || val.length > 300) return { ok: false };
      const trimmed = val.trim();
      if (trimmed) {
        const clean = sanitizeExternalUrl(trimmed);
        if (!clean) return { ok: false };
        nextSocial[k] = clean;
      }
    }
    validatedSocialLinks = nextSocial;
  }

  let validatedSettings: ShowroomSettings | undefined;
  if (!Array.isArray(parsed) && rootObj.showroomSettings !== undefined) {
    if (
      !rootObj.showroomSettings ||
      typeof rootObj.showroomSettings !== 'object' ||
      Array.isArray(rootObj.showroomSettings)
    ) {
      return { ok: false };
    }
    const st = rootObj.showroomSettings as Record<string, unknown>;
    if (
      typeof st.showSoldOnPublic !== 'boolean' ||
      typeof st.showMaintenanceOnPublic !== 'boolean'
    ) {
      return { ok: false };
    }
    validatedSettings = {
      showSoldOnPublic: st.showSoldOnPublic,
      showMaintenanceOnPublic: st.showMaintenanceOnPublic,
    };
  }

  let validatedPhones: ContactPhone[] | undefined;
  if (!Array.isArray(parsed) && rootObj.contactPhones !== undefined) {
    if (
      !Array.isArray(rootObj.contactPhones) ||
      rootObj.contactPhones.length > 20
    ) {
      return { ok: false };
    }
    const list: ContactPhone[] = [];
    for (let i = 0; i < rootObj.contactPhones.length; i += 1) {
      const p = rootObj.contactPhones[i];
      if (!p || typeof p !== 'object' || Array.isArray(p)) {
        return { ok: false };
      }
      const po = p as Record<string, unknown>;
      const id = asBoundedString(po.id, 60, `phone-${i + 1}`);
      const labelAr = asBoundedString(po.labelAr, 80);
      const labelFr = asBoundedString(po.labelFr, 80);
      const display = asBoundedString(po.display, 32);
      const whatsapp = asBoundedString(po.whatsapp, 24);
      if (!id || !labelAr || !labelFr || !display || !whatsapp) {
        return { ok: false };
      }
      list.push({ id, labelAr, labelFr, display, whatsapp });
    }
    if (list.length > 0) {
      validatedPhones = list;
    }
  }

  return {
    ok: true,
    data: {
      vehicles: validatedVehicles,
      socialLinks: validatedSocialLinks,
      showroomSettings: validatedSettings,
      contactPhones: validatedPhones,
    },
  };
}
