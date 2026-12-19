import { z } from 'zod';

/**
 * Strips potentially dangerous HTML angle brackets and trims plain text inputs.
 */
export function cleanPlainText(input: string): string {
  return input.replace(/[<>]/g, '').trim();
}

const cleanStr = (max: number, min = 0) =>
  z
    .string()
    .transform(cleanPlainText)
    .refine((v) => v.length >= min && v.length <= max, {
      message: `Text length must be between ${min} and ${max}.`,
    });

export function isAllowedServerImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500_000) return false;
  if (/^\/(?!\/)[^\s\\<>"]*$/.test(trimmed)) return true;
  if (/^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isAllowedServerExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 1000) return false;
  if (/^\/(?!\/)[^\s\\<>"]*$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
  totpCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/)
    .optional(),
  _hp: z.string().optional(),
});

export const verify2faSchema = z.object({
  tempChallengeToken: z.string().min(10).max(2048),
  totpCode: z.string().trim().regex(/^\d{6}$/),
  _hp: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(160),
  _hp: z.string().optional(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().regex(/^[a-f0-9]{64}$/),
  newPassword: z.string().min(8).max(128),
  _hp: z.string().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});

export const totpConfirmSchema = z.object({
  totpCode: z.string().trim().regex(/^\d{6}$/),
});

export const totpDisableSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  totpCode: z.string().trim().regex(/^\d{6}$/).optional(),
});

export const quoteRequestSchema = z.object({
  vehicleId: z.string().trim().min(1).max(80),
  tradeInValue: z.number().finite().min(0).max(500_000_000).default(0),
  wilayaCode: cleanStr(8).optional(),
  clientNote: cleanStr(500).optional(),
  // Optional hint strictly compared against authoritative DB price to catch tampering
  clientSubmittedPrice: z.number().finite().min(0).optional(),
  _hp: z.string().optional(),
});

export const contactRequestSchema = z.object({
  desiredModel: cleanStr(160, 1),
  budget: cleanStr(80).optional(),
  wilayaCode: cleanStr(8).optional(),
  clientNote: cleanStr(800).optional(),
  _hp: z.string().optional(),
});

export const vehicleUpsertSchema = z.object({
  id: cleanStr(80, 1),
  stockCode: cleanStr(40, 1),
  name: cleanStr(160, 1),
  year: z.number().int().min(1960).max(2035),
  price: z.number().finite().min(0).max(500_000_000),
  vehicleType: z.enum(['car', 'utility', 'truck', 'suv']),
  origin: z.enum(['chinese', 'european', 'asian']),
  transmission: z.enum(['automatic', 'manual']),
  fuel: z.enum(['petrol', 'diesel', 'hybrid']),
  mileage: z.number().finite().min(0).max(10_000_000),
  engine: cleanStr(80, 1),
  color: cleanStr(80, 1),
  status: z.enum(['available', 'reserved', 'sold', 'maintenance', 'new']),
  documentStatus: z.enum([
    'carte_grise_ready',
    'grey_card_pending',
    'customs_cleared',
    'new_registration',
  ]),
  image: z
    .string()
    .trim()
    .refine(isAllowedServerImageUrl, { message: 'Invalid image URL.' }),
  videoUrl: z
    .string()
    .trim()
    .refine(isAllowedServerExternalUrl, { message: 'Invalid video URL.' })
    .optional()
    .or(z.literal('')),
  notesAr: cleanStr(2000),
  notesFr: cleanStr(2000),
  vin: cleanStr(40).default(''),
  purchasePrice: z.number().finite().min(0).max(500_000_000).default(0),
  extraCosts: z.number().finite().min(0).max(500_000_000).default(0),
  salePrice: z.number().finite().min(0).max(500_000_000).optional(),
  supplierName: cleanStr(160).default(''),
  dateAdded: cleanStr(30).default(() => new Date().toISOString().slice(0, 10)),
  dateSold: cleanStr(30).optional(),
  internalNotes: cleanStr(4000).default(''),
  buyerName: cleanStr(160).optional(),
  buyerPhone: cleanStr(40).optional(),
});

export const vehicleStatusSchema = z.object({
  status: z.enum(['available', 'reserved', 'sold', 'maintenance', 'new']),
});

export const markSoldSchema = z.object({
  salePrice: z.number().finite().min(0).max(500_000_000),
  buyerName: cleanStr(160, 1),
  buyerPhone: cleanStr(40).default(''),
  dateSold: cleanStr(30, 4),
});

export const settingsUpdateSchema = z.object({
  visibility: z
    .object({
      showSoldOnPublic: z.boolean(),
      showMaintenanceOnPublic: z.boolean(),
    })
    .optional(),
  socialLinks: z
    .object({
      facebook: z.string().trim().refine(isAllowedServerExternalUrl),
      instagram: z.string().trim().refine(isAllowedServerExternalUrl),
      tiktok: z.string().trim().refine(isAllowedServerExternalUrl),
      youtube: z.string().trim().refine(isAllowedServerExternalUrl),
    })
    .optional(),
  contactPhones: z
    .array(
      z.object({
        id: cleanStr(60, 1),
        labelAr: cleanStr(80, 1),
        labelFr: cleanStr(80, 1),
        display: cleanStr(32, 4),
        whatsapp: cleanStr(24, 4),
      })
    )
    .min(1)
    .max(20)
    .optional(),
});

export const backupImportSchema = z.object({
  vehicles: z.array(vehicleUpsertSchema).min(1).max(500),
  socialLinks: settingsUpdateSchema.shape.socialLinks,
  showroomSettings: settingsUpdateSchema.shape.visibility,
  contactPhones: settingsUpdateSchema.shape.contactPhones,
});
