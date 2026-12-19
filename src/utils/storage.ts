import {
  DEFAULT_CONTACT_PHONES,
  INITIAL_VEHICLES,
  generateNextStockCode,
} from '../data/initialVehicles';
import { DEFAULT_SOCIAL_LINKS } from '../data/socialLinks';
import type {
  AdminAuthConfig,
  AdminLockoutState,
  AdminSessionState,
  ContactPhone,
  EncryptedVaultEnvelope,
  Language,
  PrivateVehicleRecord,
  PublicVehicle,
  ShowroomSettings,
  SocialLinks,
  ThemeMode,
  Vehicle,
} from '../types/vehicle';
import {
  DEFAULT_ADMIN_AUTH_CONFIG,
  decryptPrivateJson,
  encryptPrivateJson,
} from './crypto';
import {
  extractPrivateVehicleRecord,
  sanitizePublicVehicleList,
} from './sanitizePublicVehicle';
import { sanitizeExternalUrl } from './security';

export const STORAGE_KEYS = {
  PUBLIC_INVENTORY: 'lsc_public_inventory',
  PRIVATE_DMS_ENCRYPTED: 'lsc_private_dms_encrypted',
  ADMIN_AUTH_CONFIG: 'lsc_admin_auth_meta',
  ADMIN_LOCKOUT: 'lsc_admin_lockout',
  LEGACY_VEHICLES: 'la_suisse_vehicles_v2',
  FAVORITES: 'la_suisse_favorites_v2',
  THEME: 'la_suisse_theme_v2',
  LANGUAGE: 'la_suisse_lang_v2',
  SOCIAL_LINKS: 'la_suisse_social_links_v1',
  SHOWROOM_SETTINGS: 'la_suisse_showroom_settings_v1',
  CONTACT_PHONES: 'la_suisse_contact_phones_v1',
} as const;

export const SESSION_KEYS = {
  ADMIN_SESSION: 'lsc_admin_session',
} as const;

export const MAX_PIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 5 * 60 * 1000;
export const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;

export const DEFAULT_SHOWROOM_SETTINGS: ShowroomSettings = {
  showSoldOnPublic: true,
  showMaintenanceOnPublic: false,
};

const INITIAL_PRIVATE_BY_ID = new Map<string, PrivateVehicleRecord>(
  INITIAL_VEHICLES.map((v) => [v.id, extractPrivateVehicleRecord(v)])
);

function purgeLegacyPlaintextVehiclesIfNeeded(): PublicVehicle[] | null {
  try {
    const legacyRaw = localStorage.getItem(STORAGE_KEYS.LEGACY_VEHICLES);
    if (!legacyRaw) return null;
    localStorage.removeItem(STORAGE_KEYS.LEGACY_VEHICLES);
    const parsed: unknown = JSON.parse(legacyRaw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return sanitizePublicVehicleList(parsed as PublicVehicle[]);
  } catch {
    try {
      localStorage.removeItem(STORAGE_KEYS.LEGACY_VEHICLES);
    } catch {
      // Ignore storage errors
    }
    return null;
  }
}

export function loadPublicInventory(): PublicVehicle[] {
  const migratedFromLegacy = purgeLegacyPlaintextVehiclesIfNeeded();

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PUBLIC_INVENTORY);
    if (!raw) {
      const seed =
        migratedFromLegacy && migratedFromLegacy.length > 0
          ? migratedFromLegacy
          : sanitizePublicVehicleList(INITIAL_VEHICLES);
      savePublicInventory(seed);
      return seed;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seed = sanitizePublicVehicleList(INITIAL_VEHICLES);
      savePublicInventory(seed);
      return seed;
    }
    return sanitizePublicVehicleList(parsed as PublicVehicle[]);
  } catch {
    return sanitizePublicVehicleList(INITIAL_VEHICLES);
  }
}

export function savePublicInventory(
  items: Array<PublicVehicle | Vehicle>
): void {
  try {
    const safeDtos = sanitizePublicVehicleList(items);
    localStorage.setItem(STORAGE_KEYS.PUBLIC_INVENTORY, JSON.stringify(safeDtos));
  } catch {
    // Ignore localStorage quota or private mode failures
  }
}

export function hasEncryptedPrivateVault(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.PRIVATE_DMS_ENCRYPTED) !== null;
  } catch {
    return false;
  }
}

function buildSeedPrivateRecord(
  pub: PublicVehicle,
  index: number,
  allExisting: Vehicle[]
): PrivateVehicleRecord {
  const matched = INITIAL_PRIVATE_BY_ID.get(pub.id);
  if (matched) return matched;
  const fallbackStock = generateNextStockCode(allExisting);
  return {
    id: pub.id,
    stockCode: fallbackStock || `LSC-2026-${String(index + 1).padStart(3, '0')}`,
    documentStatus: 'carte_grise_ready',
    vin: '',
    purchasePrice: Math.round((Number(pub.price) || 0) * 0.86),
    extraCosts: 45000,
    supplierName: '',
    dateAdded: new Date().toISOString().slice(0, 10),
    internalNotes: '',
  };
}

export function mergePublicAndPrivateVehicles(
  publicList: PublicVehicle[],
  privateRecords: PrivateVehicleRecord[]
): Vehicle[] {
  const privMap = new Map<string, PrivateVehicleRecord>(
    privateRecords.map((r) => [r.id, r])
  );
  const merged: Vehicle[] = [];
  for (let i = 0; i < publicList.length; i += 1) {
    const pub = publicList[i];
    const priv = privMap.get(pub.id) ?? buildSeedPrivateRecord(pub, i, merged);
    merged.push({ ...pub, ...priv });
  }
  return merged;
}

export async function saveEncryptedPrivateDms(
  vehicles: Vehicle[],
  pin: string
): Promise<void> {
  const privateRecords = vehicles.map(extractPrivateVehicleRecord);
  const envelope = await encryptPrivateJson(privateRecords, pin);
  localStorage.setItem(
    STORAGE_KEYS.PRIVATE_DMS_ENCRYPTED,
    JSON.stringify(envelope)
  );
}

export async function loadAndDecryptPrivateDms(
  publicVehicles: PublicVehicle[],
  pin: string
): Promise<Vehicle[]> {
  const raw = localStorage.getItem(STORAGE_KEYS.PRIVATE_DMS_ENCRYPTED);
  if (!raw) {
    const seeded = mergePublicAndPrivateVehicles(
      publicVehicles,
      INITIAL_VEHICLES.map(extractPrivateVehicleRecord)
    );
    await saveEncryptedPrivateDms(seeded, pin);
    return seeded;
  }

  const envelope = JSON.parse(raw) as EncryptedVaultEnvelope;
  const decrypted = await decryptPrivateJson<PrivateVehicleRecord[]>(
    envelope,
    pin
  );
  return mergePublicAndPrivateVehicles(publicVehicles, decrypted);
}

export function loadAdminAuthConfig(): AdminAuthConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_AUTH_CONFIG);
    if (!raw) return DEFAULT_ADMIN_AUTH_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AdminAuthConfig>;
    if (
      typeof parsed.saltHex === 'string' &&
      parsed.saltHex.length >= 16 &&
      typeof parsed.pinHashHex === 'string' &&
      parsed.pinHashHex.length === 64
    ) {
      return {
        saltHex: parsed.saltHex,
        pinHashHex: parsed.pinHashHex,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
    return DEFAULT_ADMIN_AUTH_CONFIG;
  } catch {
    return DEFAULT_ADMIN_AUTH_CONFIG;
  }
}

export function saveAdminAuthConfig(config: AdminAuthConfig): void {
  localStorage.setItem(STORAGE_KEYS.ADMIN_AUTH_CONFIG, JSON.stringify(config));
}

export function loadLockoutState(): AdminLockoutState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_LOCKOUT);
    if (!raw) return { failedAttempts: 0, lockedUntil: null };
    const parsed = JSON.parse(raw) as Partial<AdminLockoutState>;
    const lockedUntil =
      typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : null;
    if (lockedUntil && Date.now() >= lockedUntil) {
      const reset: AdminLockoutState = { failedAttempts: 0, lockedUntil: null };
      saveLockoutState(reset);
      return reset;
    }
    return {
      failedAttempts:
        typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
      lockedUntil,
    };
  } catch {
    return { failedAttempts: 0, lockedUntil: null };
  }
}

export function saveLockoutState(state: AdminLockoutState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ADMIN_LOCKOUT, JSON.stringify(state));
  } catch {
    // Ignore storage failures
  }
}

export function clearLockoutState(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.ADMIN_LOCKOUT);
  } catch {
    // Ignore storage failures
  }
}

export function loadAdminSession(): AdminSessionState | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEYS.ADMIN_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSessionState>;
    if (
      typeof parsed.authenticatedAt !== 'number' ||
      typeof parsed.lastActivityAt !== 'number'
    ) {
      clearAdminSession();
      return null;
    }
    if (Date.now() - parsed.lastActivityAt >= INACTIVITY_TIMEOUT_MS) {
      clearAdminSession();
      return null;
    }
    return {
      authenticatedAt: parsed.authenticatedAt,
      lastActivityAt: parsed.lastActivityAt,
    };
  } catch {
    return null;
  }
}

export function saveAdminSession(state: AdminSessionState): void {
  try {
    sessionStorage.setItem(SESSION_KEYS.ADMIN_SESSION, JSON.stringify(state));
  } catch {
    // Ignore sessionStorage failures
  }
}

export function clearAdminSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEYS.ADMIN_SESSION);
  } catch {
    // Ignore sessionStorage failures
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FAVORITES);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(ids));
  } catch {
    // Ignore storage failures
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch {
    // Ignore storage failures
  }
}

export function loadLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    return saved === 'fr' ? 'fr' : 'ar';
  } catch {
    return 'ar';
  }
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LANGUAGE, lang);
  } catch {
    // Ignore storage failures
  }
}

function sanitizeStoredSocialLink(
  candidate: unknown,
  fallback: string
): string {
  if (typeof candidate !== 'string') return fallback;
  const trimmed = candidate.trim();
  if (trimmed === '') return '';
  return sanitizeExternalUrl(trimmed) || fallback;
}

export function loadSocialLinks(): SocialLinks {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SOCIAL_LINKS);
    if (!raw) return DEFAULT_SOCIAL_LINKS;
    const parsed = JSON.parse(raw) as Partial<SocialLinks>;
    return {
      facebook: sanitizeStoredSocialLink(
        parsed.facebook,
        DEFAULT_SOCIAL_LINKS.facebook
      ),
      instagram: sanitizeStoredSocialLink(
        parsed.instagram,
        DEFAULT_SOCIAL_LINKS.instagram
      ),
      tiktok: sanitizeStoredSocialLink(
        parsed.tiktok,
        DEFAULT_SOCIAL_LINKS.tiktok
      ),
      youtube: sanitizeStoredSocialLink(
        parsed.youtube,
        DEFAULT_SOCIAL_LINKS.youtube
      ),
    };
  } catch {
    return DEFAULT_SOCIAL_LINKS;
  }
}

export function saveSocialLinks(links: SocialLinks): void {
  try {
    const clean: SocialLinks = {
      facebook: sanitizeExternalUrl(links.facebook),
      instagram: sanitizeExternalUrl(links.instagram),
      tiktok: sanitizeExternalUrl(links.tiktok),
      youtube: sanitizeExternalUrl(links.youtube),
    };
    localStorage.setItem(STORAGE_KEYS.SOCIAL_LINKS, JSON.stringify(clean));
  } catch {
    // Ignore storage failures
  }
}

export function loadShowroomSettings(): ShowroomSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SHOWROOM_SETTINGS);
    if (!raw) return DEFAULT_SHOWROOM_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ShowroomSettings>;
    return {
      showSoldOnPublic:
        typeof parsed.showSoldOnPublic === 'boolean'
          ? parsed.showSoldOnPublic
          : DEFAULT_SHOWROOM_SETTINGS.showSoldOnPublic,
      showMaintenanceOnPublic:
        typeof parsed.showMaintenanceOnPublic === 'boolean'
          ? parsed.showMaintenanceOnPublic
          : DEFAULT_SHOWROOM_SETTINGS.showMaintenanceOnPublic,
    };
  } catch {
    return DEFAULT_SHOWROOM_SETTINGS;
  }
}

export function saveShowroomSettings(settings: ShowroomSettings): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.SHOWROOM_SETTINGS,
      JSON.stringify(settings)
    );
  } catch {
    // Ignore storage failures
  }
}

export function loadContactPhones(): ContactPhone[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONTACT_PHONES);
    if (!raw) return DEFAULT_CONTACT_PHONES;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_CONTACT_PHONES;
    }
    return parsed as ContactPhone[];
  } catch {
    return DEFAULT_CONTACT_PHONES;
  }
}

export function saveContactPhones(phones: ContactPhone[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CONTACT_PHONES, JSON.stringify(phones));
  } catch {
    // Ignore storage failures
  }
}
