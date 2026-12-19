import {
  buildWhatsAppUrl,
  normalizeTelHref,
  normalizeWhatsappDigits,
} from '../data/initialVehicles';

export const MIN_HUMAN_FILL_MS = 1500;
export const RATE_LIMIT_MAX_ACTIONS = 3;
export const RATE_LIMIT_WINDOW_MS = 2 * 60 * 1000;

const RATE_LIMIT_STORAGE_KEY = 'lsc_rate_limit_actions_v1';
let memoryActionTimestamps: number[] = [];

// Char codes for the default dealership line (assembled dynamically on user click)
const DEFAULT_TEL_PROTOCOL_CODES = [116, 101, 108, 58];
const DEFAULT_WA_ORIGIN_CODES = [
  104, 116, 116, 112, 115, 58, 47, 47, 119, 97, 46, 109, 101, 47,
];
const DEFAULT_PHONE_DISPLAY_CODES = [
  48, 53, 52, 48, 32, 52, 48, 32, 48, 55, 32, 50, 49,
];
const DEFAULT_WA_DIGITS_CODES = [
  50, 49, 51, 53, 52, 48, 52, 48, 48, 55, 50, 49,
];

function decodeCodes(codes: number[]): string {
  return String.fromCharCode(...codes);
}

/**
 * Returns a hidden honeypot trap status: true if a bot filled the hidden field.
 */
export function isHoneypotTriggered(trapValue: string): boolean {
  return typeof trapValue === 'string' && trapValue.trim().length > 0;
}

/**
 * Ensures form submission was not performed instantaneously (< 1.5s) by a script.
 */
export function isHumanFillTimeValid(
  mountedAtMs: number,
  nowMs = Date.now()
): boolean {
  return nowMs - mountedAtMs >= MIN_HUMAN_FILL_MS;
}

function readRateLimitTimestamps(nowMs: number): number[] {
  const cutoff = nowMs - RATE_LIMIT_WINDOW_MS;
  try {
    const raw = localStorage.getItem(RATE_LIMIT_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const clean = parsed.filter(
          (ts): ts is number =>
            typeof ts === 'number' && Number.isFinite(ts) && ts > cutoff
        );
        memoryActionTimestamps = clean;
        return clean;
      }
    }
  } catch {
    // Fallback cleanly to in-memory timestamps
  }
  memoryActionTimestamps = memoryActionTimestamps.filter((ts) => ts > cutoff);
  return memoryActionTimestamps;
}

function writeRateLimitTimestamps(timestamps: number[]): void {
  memoryActionTimestamps = timestamps;
  try {
    localStorage.setItem(RATE_LIMIT_STORAGE_KEY, JSON.stringify(timestamps));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function getRateLimitStatus(nowMs = Date.now()): {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
} {
  const recent = readRateLimitTimestamps(nowMs);
  if (recent.length < RATE_LIMIT_MAX_ACTIONS) {
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: RATE_LIMIT_MAX_ACTIONS - recent.length,
    };
  }
  const oldest = Math.min(...recent);
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - nowMs) / 1000)
  );
  return {
    allowed: false,
    retryAfterSeconds,
    remaining: 0,
  };
}

export function consumeRateLimitSlot(
  nowMs = Date.now()
):
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSeconds: number } {
  const recent = readRateLimitTimestamps(nowMs);
  if (recent.length >= RATE_LIMIT_MAX_ACTIONS) {
    const oldest = Math.min(...recent);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - nowMs) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  const next = [...recent, nowMs];
  writeRateLimitTimestamps(next);
  return { allowed: true, remaining: RATE_LIMIT_MAX_ACTIONS - next.length };
}

export function clearRateLimitHistory(): void {
  memoryActionTimestamps = [];
  try {
    localStorage.removeItem(RATE_LIMIT_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function getDefaultDisplayParts(): string[] {
  return decodeCodes(DEFAULT_PHONE_DISPLAY_CODES).split(' ');
}

export function splitPhoneDisplayParts(display?: string): string[] {
  const trimmed = display?.trim();
  if (!trimmed) return getDefaultDisplayParts();
  return trimmed.split(/\s+/);
}

/**
 * Dynamically assembles `tel:...` URI only on user click (anti-scraping).
 */
export function triggerDynamicCall(displayOrRaw?: string): void {
  const href = displayOrRaw?.trim()
    ? normalizeTelHref(displayOrRaw)
    : `${decodeCodes(DEFAULT_TEL_PROTOCOL_CODES)}+${decodeCodes(DEFAULT_WA_DIGITS_CODES)}`;
  window.location.href = href;
}

/**
 * Dynamically assembles WhatsApp target URL only on user click (anti-scraping).
 */
export function triggerDynamicWhatsApp(
  message: string,
  whatsappNumber?: string
): void {
  const digits = whatsappNumber?.trim()
    ? normalizeWhatsappDigits(whatsappNumber)
    : decodeCodes(DEFAULT_WA_DIGITS_CODES);
  const dynamicUrl = `${decodeCodes(DEFAULT_WA_ORIGIN_CODES)}${digits}?text=${encodeURIComponent(message)}`;
  const fallbackSafeUrl = whatsappNumber
    ? buildWhatsAppUrl(message, digits)
    : dynamicUrl;
  window.open(fallbackSafeUrl, '_blank', 'noopener,noreferrer');
}
