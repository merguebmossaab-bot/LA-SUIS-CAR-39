import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createClient,
  type Client,
  type InValue,
  type Transaction,
} from '@libsql/client';
import bcrypt from 'bcryptjs';
import { ENV } from '../config/env.js';

export type VehicleType = 'car' | 'utility' | 'truck' | 'suv';
export type VehicleOrigin = 'chinese' | 'european' | 'asian';
export type TransmissionType = 'automatic' | 'manual';
export type FuelType = 'petrol' | 'diesel' | 'hybrid';
export type VehicleStatus =
  | 'available'
  | 'reserved'
  | 'sold'
  | 'maintenance'
  | 'new';
export type DocumentStatus =
  | 'carte_grise_ready'
  | 'grey_card_pending'
  | 'customs_cleared'
  | 'new_registration';

export interface PublicVehicleRow {
  id: string;
  name: string;
  year: number;
  price: number;
  vehicleType: VehicleType;
  origin: VehicleOrigin;
  transmission: TransmissionType;
  fuel: FuelType;
  mileage: number;
  engine: string;
  color: string;
  status: VehicleStatus;
  image: string;
  videoUrl?: string;
  notesAr: string;
  notesFr: string;
}

export interface FullVehicleRow extends PublicVehicleRow {
  stockCode: string;
  documentStatus: DocumentStatus;
  vin: string;
  purchasePrice: number;
  extraCosts: number;
  salePrice?: number;
  supplierName: string;
  dateAdded: string;
  dateSold?: string;
  internalNotes: string;
  buyerName?: string;
  buyerPhone?: string;
}

export interface AdminUserRow {
  id: string;
  email: string;
  password_hash: string;
  totp_secret: string | null;
  pending_totp_secret: string | null;
  totp_enabled: number;
  failed_attempts: number;
  locked_until: number | null;
  created_at: string;
  updated_at: string;
}

export interface PasswordResetRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: number;
  used_at: number | null;
  created_at: string;
}

export interface SecurityLogRow {
  id: string;
  event_type: string;
  severity: 'info' | 'warning' | 'critical';
  ip: string;
  path: string;
  details: string;
  created_at: string;
}

type SqlExecutor = Pick<Client, 'execute'> | Pick<Transaction, 'execute'>;

function ensureLocalLibsqlDir(url: string): void {
  if (!url.startsWith('file:')) return;
  const raw = url.slice('file:'.length);
  if (!raw || raw === ':memory:') return;
  const resolvedPath =
    url.startsWith('file:///') || url.startsWith('file://localhost/')
      ? fileURLToPath(url)
      : path.resolve(ENV.PROJECT_ROOT, raw);
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
}

ensureLocalLibsqlDir(ENV.TURSO_DATABASE_URL);

export const db: Client = createClient({
  url: ENV.TURSO_DATABASE_URL,
  ...(ENV.TURSO_AUTH_TOKEN ? { authToken: ENV.TURSO_AUTH_TOKEN } : {}),
});

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    totp_secret TEXT,
    pending_totp_secret TEXT,
    totp_enabled INTEGER NOT NULL DEFAULT 0,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    token_hash TEXT UNIQUE NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at INTEGER,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY,
    stock_code TEXT NOT NULL,
    name TEXT NOT NULL,
    year INTEGER NOT NULL,
    price INTEGER NOT NULL,
    vehicle_type TEXT NOT NULL,
    origin TEXT NOT NULL,
    transmission TEXT NOT NULL,
    fuel TEXT NOT NULL,
    mileage INTEGER NOT NULL,
    engine TEXT NOT NULL,
    color TEXT NOT NULL,
    status TEXT NOT NULL,
    document_status TEXT NOT NULL,
    image TEXT NOT NULL,
    video_url TEXT,
    notes_ar TEXT NOT NULL,
    notes_fr TEXT NOT NULL,
    vin TEXT NOT NULL DEFAULT '',
    purchase_price INTEGER NOT NULL DEFAULT 0,
    extra_costs INTEGER NOT NULL DEFAULT 0,
    sale_price INTEGER,
    supplier_name TEXT NOT NULL DEFAULT '',
    date_added TEXT NOT NULL,
    date_sold TEXT,
    internal_notes TEXT NOT NULL DEFAULT '',
    buyer_name TEXT,
    buyer_phone TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS showroom_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    vehicle_id TEXT,
    authoritative_price INTEGER,
    trade_in_value INTEGER,
    remaining_balance INTEGER,
    wilaya_code TEXT,
    desired_model TEXT,
    client_note TEXT,
    ip TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS security_logs (
    id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    severity TEXT NOT NULL,
    ip TEXT NOT NULL,
    path TEXT NOT NULL,
    details TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`;

const SEED_VEHICLES: FullVehicleRow[] = [
  {
    id: 'renault-symbol-2019',
    stockCode: 'LSC-2026-001',
    vin: 'VF1LSR00561428910',
    name: 'Renault Symbol',
    year: 2019,
    price: 1350000,
    purchasePrice: 1180000,
    extraCosts: 35000,
    vehicleType: 'car',
    origin: 'european',
    transmission: 'manual',
    fuel: 'petrol',
    mileage: 78000,
    engine: '1.6 MPI 80ch',
    color: 'أبيض جليدي / Blanc Glacier',
    status: 'available',
    documentStatus: 'carte_grise_ready',
    supplierName: 'مورد خاص — بسكرة',
    dateAdded: '2026-11-05',
    image:
      'https://images.unsplash.com/photo-1623869675781-80aa31012a5a?auto=format&fit=crop&w=1200&q=85',
    notesAr:
      'سيارة اقتصادية وموثوقة جداً، صيانة منتظمة وطلاء نظيف، بطاقة رمادية صافية وجاهزة للتحويل الفوري في الوادي.',
    notesFr:
      'Berline économique et fiable, entretien régulier, carrosserie propre et carte grise prête pour mutation immédiate à El Oued.',
    internalNotes: 'تم تغيير طقم الفرامل وتلميع الهيكل.',
  },
  {
    id: 'dfsk-k01s-2024',
    stockCode: 'LSC-2026-002',
    vin: 'LVZ234189R4019284',
    name: 'DFSK K01S Mini Truck',
    year: 2024,
    price: 1480000,
    purchasePrice: 1310000,
    extraCosts: 25000,
    vehicleType: 'truck',
    origin: 'chinese',
    transmission: 'manual',
    fuel: 'petrol',
    mileage: 0,
    engine: '1.2L 88ch',
    color: 'أبيض تجاري / Blanc Utilitaire',
    status: 'new',
    documentStatus: 'new_registration',
    supplierName: 'الموزع المعتمد DFSK — سطيف',
    dateAdded: '2026-12-12',
    image:
      'https://images.unsplash.com/photo-1714213624189-9a9fc8a0736a?auto=format&fit=crop&w=1200&q=85',
    videoUrl: 'https://www.tiktok.com/@lasuisseautomobiles',
    notesAr:
      'شاحنة خفيفة جديدة 00 كم، مثالية للتجارة ونقل البضائع والعمل الفلاحي في ولاية الوادي، استهلاك اقتصادي وحمولة عملية.',
    notesFr:
      'Mini camion neuf 00 km, idéal pour le commerce, la livraison urbaine et l’activité agricole à El Oued. Faible consommation.',
    internalNotes: 'ملف الترقيم الأولي جاهز مع الفاتورة الأصلية.',
  },
  {
    id: 'chery-tiggo-4-pro-2024',
    stockCode: 'LSC-2026-003',
    vin: 'LVVDB11B5RD048219',
    name: 'Chery Tiggo 4 Pro',
    year: 2024,
    price: 2850000,
    purchasePrice: 2540000,
    extraCosts: 40000,
    vehicleType: 'suv',
    origin: 'chinese',
    transmission: 'automatic',
    fuel: 'petrol',
    mileage: 1200,
    engine: '1.5L CVT 113ch',
    color: 'رمادي تيتانيوم / Gris Titane',
    status: 'new',
    documentStatus: 'carte_grise_ready',
    supplierName: 'عميل مباشر — الوادي',
    dateAdded: '2026-12-10',
    image:
      'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1200&q=85',
    videoUrl: 'https://www.instagram.com/reel/',
    notesAr:
      'شيري تيجو 4 برو شبه جديدة، شاشة لمس كبيرة، كاميرا 360 درجة، سقف بانورامي وتجهيزات راحة حديثة.',
    notesFr:
      'Chery Tiggo 4 Pro quasi neuve, grand écran tactile, caméra 360°, toit panoramique et équipements modernes.',
    internalNotes: 'تأكد من سجل الضمان الأصلي عند التسليم.',
  },
  {
    id: 'jac-n55-truck-2023',
    stockCode: 'LSC-2026-004',
    vin: 'LJ11KCBD0P4008112',
    name: 'JAC N55 Commercial Truck',
    year: 2023,
    price: 4600000,
    purchasePrice: 4180000,
    extraCosts: 70000,
    vehicleType: 'truck',
    origin: 'chinese',
    transmission: 'manual',
    fuel: 'diesel',
    mileage: 31000,
    engine: '2.8L Turbo Diesel',
    color: 'أبيض / Blanc',
    status: 'available',
    documentStatus: 'grey_card_pending',
    supplierName: 'شركة النقل والتجارة — ورقلة',
    dateAdded: '2026-10-18',
    image:
      'https://images.unsplash.com/photo-1591768793355-74d04bb6608f?auto=format&fit=crop&w=1200&q=85',
    notesAr:
      'شاحنة جاك N55 ديزل تيربو قوية ومخصصة للشحن بين الولايات، هيكل سليم ومحرك بدون أي ملاحظات.',
    notesFr:
      'Camion JAC N55 Turbo Diesel robuste dédié au transport inter-wilayas. Châssis impeccable et mécanique saine.',
    internalNotes: 'تم تجديد الإطارات الخلفية والبطارية، متابعة تحويل البطاقة.',
  },
  {
    id: 'hyundai-tucson-2022',
    stockCode: 'LSC-2026-005',
    vin: 'KMHJ3813MNU219044',
    name: 'Hyundai Tucson',
    year: 2022,
    price: 4950000,
    purchasePrice: 4480000,
    extraCosts: 55000,
    vehicleType: 'suv',
    origin: 'asian',
    transmission: 'automatic',
    fuel: 'diesel',
    mileage: 42000,
    engine: '1.6 CRDi 136ch',
    color: 'أسود ميتاليك / Noir Fantôme',
    status: 'available',
    documentStatus: 'carte_grise_ready',
    supplierName: 'عميل مباشر — الوادي',
    dateAdded: '2026-11-28',
    image:
      'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1200&q=85',
    videoUrl: 'https://www.facebook.com/lasuisseautomobiles',
    notesAr:
      'هيونداي توسان ديزل أوتوماتيك بحالة ممتازة، مقصورة واسعة، تثبيت سرعة، وراحة قيادة استثنائية للعائلات.',
    notesFr:
      'Hyundai Tucson CRDi automatique en excellent état, intérieur spacieux et confort familial remarquable.',
    internalNotes: 'تغيير زيت القير وصيانة شاملة قبل العرض.',
  },
  {
    id: 'vw-golf-8-r-line-2023',
    stockCode: 'LSC-2026-006',
    vin: 'WVWZZZCDZPW091427',
    name: 'Volkswagen Golf 8 R-Line',
    year: 2023,
    price: 6800000,
    purchasePrice: 6250000,
    extraCosts: 65000,
    vehicleType: 'car',
    origin: 'european',
    transmission: 'automatic',
    fuel: 'diesel',
    mileage: 19500,
    engine: '2.0 TDI 150ch DSG',
    color: 'رمادي قمر / Gris Lunaire',
    status: 'available',
    documentStatus: 'customs_cleared',
    supplierName: 'مستورد معتمد — الجزائر العاصمة',
    dateAdded: '2026-12-08',
    image:
      'https://images.unsplash.com/photo-1605475300127-0a31e8273bc2?auto=format&fit=crop&w=1200&q=85',
    videoUrl: 'https://www.youtube.com/@lasuisseautomobiles',
    notesAr:
      'جولف 8 آر لاين ديزل DSG أصلية بدون صبغة، سقف بانورامي، قمرة رقمية بالكامل وإضاءة محيطية فاخرة.',
    notesFr:
      'Golf 8 R-Line TDI DSG peinture d’origine sans retouche, toit ouvrant panoramique, Digital Cockpit et éclairage d’ambiance.',
    internalNotes: 'ملف الجمركة مكتمل 100%.',
  },
  {
    id: 'peugeot-partner-2022',
    stockCode: 'LSC-2026-007',
    vin: 'VF3EFYHYPNN082411',
    name: 'Peugeot Partner Utility',
    year: 2022,
    price: 2650000,
    purchasePrice: 2350000,
    extraCosts: 40000,
    vehicleType: 'utility',
    origin: 'european',
    transmission: 'manual',
    fuel: 'diesel',
    mileage: 54000,
    engine: '1.6 HDi 92ch',
    color: 'رمادي ألمنيوم / Gris Aluminium',
    status: 'sold',
    documentStatus: 'carte_grise_ready',
    supplierName: 'مؤسسة توزيع — الوادي',
    dateAdded: '2026-10-04',
    dateSold: '2026-12-14',
    salePrice: 2620000,
    buyerName: 'مؤسسة النجاح للتوزيع',
    buyerPhone: '0661 88 22 10',
    image:
      'https://images.unsplash.com/photo-1648195981533-d8a2273eb0e5?auto=format&fit=crop&w=1200&q=85',
    notesAr:
      'بيجو بارتنر نفعية ديزل اقتصادية جداً في استهلاك الوقود، نظيفة من الداخل والخارج ومثالية للعمل اليومي.',
    notesFr:
      'Peugeot Partner utilitaire HDi très sobre en carburant, propre et parfaitement adaptée aux professionnels.',
    internalNotes: 'تم التسليم بالمفاتيح الاحتياطية.',
  },
  {
    id: 'toyota-hilux-4x4-2024',
    stockCode: 'LSC-2026-008',
    vin: 'MROKA3CD801192837',
    name: 'Toyota Hilux 4x4',
    year: 2024,
    price: 8900000,
    purchasePrice: 8200000,
    extraCosts: 80000,
    vehicleType: 'suv',
    origin: 'asian',
    transmission: 'automatic',
    fuel: 'diesel',
    mileage: 5000,
    engine: '2.8L D-4D 4x4',
    color: 'أبيض لؤلؤي / Blanc Nacré',
    status: 'new',
    documentStatus: 'customs_cleared',
    supplierName: 'مستورد — ورقلة',
    dateAdded: '2026-12-15',
    image:
      'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=1200&q=85',
    videoUrl: 'https://www.tiktok.com/@lasuisseautomobiles',
    notesAr:
      'تويوتا هايلوكس 4x4 أوتوماتيك بحالة الوكالة، دفع رباعي حقيقي مهيأ للصحراء والطرقات الصعبة، وثائق صافية.',
    notesFr:
      'Toyota Hilux 4x4 automatique état neuf, transmission intégrale prête pour toutes pistes sahariennes, dossier clair.',
    internalNotes: 'حالة شبه جديدة، مطابقة لرقم الشاسيه.',
  },
];

const UPSERT_VEHICLE_SQL = `
  INSERT INTO vehicles (
    id, stock_code, name, year, price, vehicle_type, origin, transmission,
    fuel, mileage, engine, color, status, document_status, image, video_url,
    notes_ar, notes_fr, vin, purchase_price, extra_costs, sale_price,
    supplier_name, date_added, date_sold, internal_notes, buyer_name,
    buyer_phone, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    stock_code = excluded.stock_code,
    name = excluded.name,
    year = excluded.year,
    price = excluded.price,
    vehicle_type = excluded.vehicle_type,
    origin = excluded.origin,
    transmission = excluded.transmission,
    fuel = excluded.fuel,
    mileage = excluded.mileage,
    engine = excluded.engine,
    color = excluded.color,
    status = excluded.status,
    document_status = excluded.document_status,
    image = excluded.image,
    video_url = excluded.video_url,
    notes_ar = excluded.notes_ar,
    notes_fr = excluded.notes_fr,
    vin = excluded.vin,
    purchase_price = excluded.purchase_price,
    extra_costs = excluded.extra_costs,
    sale_price = excluded.sale_price,
    supplier_name = excluded.supplier_name,
    date_added = excluded.date_added,
    date_sold = excluded.date_sold,
    internal_notes = excluded.internal_notes,
    buyer_name = excluded.buyer_name,
    buyer_phone = excluded.buyer_phone,
    updated_at = excluded.updated_at
`;

function toVehicleArgs(v: FullVehicleRow, updatedAt: string): InValue[] {
  return [
    v.id,
    v.stockCode,
    v.name,
    v.year,
    v.price,
    v.vehicleType,
    v.origin,
    v.transmission,
    v.fuel,
    v.mileage,
    v.engine,
    v.color,
    v.status,
    v.documentStatus,
    v.image,
    v.videoUrl ?? null,
    v.notesAr,
    v.notesFr,
    v.vin,
    v.purchasePrice,
    v.extraCosts,
    v.salePrice ?? null,
    v.supplierName,
    v.dateAdded,
    v.dateSold ?? null,
    v.internalNotes,
    v.buyerName ?? null,
    v.buyerPhone ?? null,
    updatedAt,
  ];
}

function mapPublicVehicleRow(r: Record<string, unknown>): PublicVehicleRow {
  return {
    id: String(r.id),
    name: String(r.name),
    year: Number(r.year),
    price: Number(r.price),
    vehicleType: r.vehicle_type as VehicleType,
    origin: r.origin as VehicleOrigin,
    transmission: r.transmission as TransmissionType,
    fuel: r.fuel as FuelType,
    mileage: Number(r.mileage),
    engine: String(r.engine),
    color: String(r.color),
    status: r.status as VehicleStatus,
    image: String(r.image),
    ...(r.video_url ? { videoUrl: String(r.video_url) } : {}),
    notesAr: String(r.notes_ar),
    notesFr: String(r.notes_fr),
  };
}

function mapFullVehicleRow(r: Record<string, unknown>): FullVehicleRow {
  return {
    ...mapPublicVehicleRow(r),
    stockCode: String(r.stock_code),
    documentStatus: r.document_status as DocumentStatus,
    vin: String(r.vin || ''),
    purchasePrice: Number(r.purchase_price || 0),
    extraCosts: Number(r.extra_costs || 0),
    ...(r.sale_price !== null && r.sale_price !== undefined
      ? { salePrice: Number(r.sale_price) }
      : {}),
    supplierName: String(r.supplier_name || ''),
    dateAdded: String(r.date_added),
    ...(r.date_sold ? { dateSold: String(r.date_sold) } : {}),
    internalNotes: String(r.internal_notes || ''),
    ...(r.buyer_name ? { buyerName: String(r.buyer_name) } : {}),
    ...(r.buyer_phone ? { buyerPhone: String(r.buyer_phone) } : {}),
  };
}

function mapAdminUserRow(r: Record<string, unknown>): AdminUserRow {
  return {
    id: String(r.id),
    email: String(r.email),
    password_hash: String(r.password_hash),
    totp_secret: r.totp_secret ? String(r.totp_secret) : null,
    pending_totp_secret: r.pending_totp_secret
      ? String(r.pending_totp_secret)
      : null,
    totp_enabled: Number(r.totp_enabled || 0),
    failed_attempts: Number(r.failed_attempts || 0),
    locked_until:
      r.locked_until !== null && r.locked_until !== undefined
        ? Number(r.locked_until)
        : null,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  };
}

async function seedVehiclesWithExecutor(exec: SqlExecutor): Promise<void> {
  const now = new Date().toISOString();
  for (const v of SEED_VEHICLES) {
    await exec.execute({
      sql: UPSERT_VEHICLE_SQL,
      args: toVehicleArgs(v, now),
    });
  }
}

export async function seedInitialVehiclesToDb(): Promise<void> {
  await seedVehiclesWithExecutor(db);
}

let initPromise: Promise<void> | null = null;

async function performDatabaseInitialization(): Promise<void> {
  await db.execute('PRAGMA foreign_keys = ON;');
  await db.executeMultiple(SCHEMA_SQL);

  const adminCountRes = await db.execute(
    'SELECT COUNT(*) as cnt FROM admin_users'
  );
  if (Number(adminCountRes.rows[0]?.cnt ?? 0) === 0) {
    const now = new Date().toISOString();
    const passwordHash = await bcrypt.hash(ENV.ADMIN_INITIAL_PASSWORD, 12);
    await db.execute({
      sql: `INSERT INTO admin_users (
        id, email, password_hash, totp_secret, pending_totp_secret,
        totp_enabled, failed_attempts, locked_until, created_at, updated_at
      ) VALUES (?, ?, ?, NULL, NULL, 0, 0, NULL, ?, ?)`,
      args: [
        `admin-${crypto.randomUUID()}`,
        ENV.ADMIN_INITIAL_EMAIL,
        passwordHash,
        now,
        now,
      ],
    });
  }

  const vehicleCountRes = await db.execute(
    'SELECT COUNT(*) as cnt FROM vehicles'
  );
  if (Number(vehicleCountRes.rows[0]?.cnt ?? 0) === 0) {
    await seedInitialVehiclesToDb();
  }

  const settingsCountRes = await db.execute(
    'SELECT COUNT(*) as cnt FROM showroom_settings'
  );
  if (Number(settingsCountRes.rows[0]?.cnt ?? 0) === 0) {
    const now = new Date().toISOString();
    const defaults: Array<[string, unknown]> = [
      [
        'visibility',
        { showSoldOnPublic: true, showMaintenanceOnPublic: false },
      ],
      [
        'social_links',
        {
          facebook: 'https://www.facebook.com/lasuisseautomobiles',
          instagram: 'https://www.instagram.com/lasuisseautomobiles',
          tiktok: 'https://www.tiktok.com/@lasuisseautomobiles',
          youtube: 'https://www.youtube.com/@lasuisseautomobiles',
        },
      ],
      [
        'contact_phones',
        [
          {
            id: 'phone-primary',
            labelAr: 'الرقم الرئيسي والمبيعات',
            labelFr: 'Ligne principale & Ventes',
            display: '0540 40 07 21',
            whatsapp: '213540400721',
          },
        ],
      ],
    ];
    for (const [key, value] of defaults) {
      await db.execute({
        sql: 'INSERT OR IGNORE INTO showroom_settings (key, value_json, updated_at) VALUES (?, ?, ?)',
        args: [key, JSON.stringify(value), now],
      });
    }
  }
}

/**
 * Ensures Turso/LibSQL schema and bootstrap records exist exactly once per process.
 */
export async function initDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = performDatabaseInitialization().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

export function closeDatabase(): void {
  db.close();
}

/**
 * Least-privilege public SQL projection: NEVER selects VIN, financial, buyer,
 * supplier, stockCode, documentStatus, or internalNotes columns.
 */
export async function getPublicVehicles(): Promise<PublicVehicleRow[]> {
  const res = await db.execute(
    `SELECT id, name, year, price, vehicle_type, origin, transmission,
            fuel, mileage, engine, color, status, image, video_url,
            notes_ar, notes_fr
     FROM vehicles
     ORDER BY year DESC, price ASC`
  );
  return res.rows.map((r) =>
    mapPublicVehicleRow(r as unknown as Record<string, unknown>)
  );
}

export async function getPublicVehicleById(
  id: string
): Promise<PublicVehicleRow | null> {
  const res = await db.execute({
    sql: `SELECT id, name, year, price, vehicle_type, origin, transmission,
                 fuel, mileage, engine, color, status, image, video_url,
                 notes_ar, notes_fr
          FROM vehicles WHERE id = ?`,
    args: [id],
  });
  const row = res.rows[0];
  if (!row) return null;
  return mapPublicVehicleRow(row as unknown as Record<string, unknown>);
}

export async function getPrivateVehiclesAdmin(): Promise<FullVehicleRow[]> {
  const res = await db.execute(
    'SELECT * FROM vehicles ORDER BY date_added DESC, year DESC'
  );
  return res.rows.map((r) =>
    mapFullVehicleRow(r as unknown as Record<string, unknown>)
  );
}

export async function upsertVehicleAdmin(v: FullVehicleRow): Promise<void> {
  const now = new Date().toISOString();
  await db.execute({
    sql: UPSERT_VEHICLE_SQL,
    args: toVehicleArgs(v, now),
  });
}

export async function deleteVehicleAdmin(id: string): Promise<boolean> {
  const res = await db.execute({
    sql: 'DELETE FROM vehicles WHERE id = ?',
    args: [id],
  });
  return Number(res.rowsAffected) > 0;
}

export async function replaceAllVehiclesAdmin(
  list: FullVehicleRow[]
): Promise<void> {
  const now = new Date().toISOString();
  const tx = await db.transaction('write');
  try {
    await tx.execute('DELETE FROM vehicles');
    for (const v of list) {
      await tx.execute({
        sql: UPSERT_VEHICLE_SQL,
        args: toVehicleArgs(v, now),
      });
    }
    await tx.commit();
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

export async function getShowroomConfig(): Promise<{
  visibility: { showSoldOnPublic: boolean; showMaintenanceOnPublic: boolean };
  socialLinks: {
    facebook: string;
    instagram: string;
    tiktok: string;
    youtube: string;
  };
  contactPhones: Array<{
    id: string;
    labelAr: string;
    labelFr: string;
    display: string;
    whatsapp: string;
  }>;
}> {
  const res = await db.execute(
    'SELECT key, value_json FROM showroom_settings'
  );
  const map = new Map(
    res.rows.map((r) => [String(r.key), JSON.parse(String(r.value_json))])
  );
  return {
    visibility: map.get('visibility') ?? {
      showSoldOnPublic: true,
      showMaintenanceOnPublic: false,
    },
    socialLinks: map.get('social_links') ?? {
      facebook: 'https://www.facebook.com/lasuisseautomobiles',
      instagram: 'https://www.instagram.com/lasuisseautomobiles',
      tiktok: 'https://www.tiktok.com/@lasuisseautomobiles',
      youtube: 'https://www.youtube.com/@lasuisseautomobiles',
    },
    contactPhones: map.get('contact_phones') ?? [
      {
        id: 'phone-primary',
        labelAr: 'الرقم الرئيسي والمبيعات',
        labelFr: 'Ligne principale & Ventes',
        display: '0540 40 07 21',
        whatsapp: '213540400721',
      },
    ],
  };
}

export async function saveShowroomSettingKey(
  key: string,
  value: unknown
): Promise<void> {
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO showroom_settings (key, value_json, updated_at)
          VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
    args: [key, JSON.stringify(value), now],
  });
}

export async function recordQuoteInquiry(data: {
  vehicleId: string;
  authoritativePrice: number;
  tradeInValue: number;
  remainingBalance: number;
  wilayaCode?: string;
  clientNote?: string;
  ip: string;
}): Promise<string> {
  const id = `inq-${crypto.randomUUID()}`;
  await db.execute({
    sql: `INSERT INTO inquiries (
      id, kind, vehicle_id, authoritative_price, trade_in_value,
      remaining_balance, wilaya_code, desired_model, client_note, ip, created_at
    ) VALUES (?, 'quote', ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
    args: [
      id,
      data.vehicleId,
      data.authoritativePrice,
      data.tradeInValue,
      data.remainingBalance,
      data.wilayaCode ?? null,
      data.clientNote ?? null,
      data.ip,
      new Date().toISOString(),
    ],
  });
  return id;
}

export async function recordContactInquiry(data: {
  desiredModel: string;
  budget?: string;
  wilayaCode?: string;
  clientNote?: string;
  ip: string;
}): Promise<string> {
  const id = `inq-${crypto.randomUUID()}`;
  await db.execute({
    sql: `INSERT INTO inquiries (
      id, kind, vehicle_id, authoritative_price, trade_in_value,
      remaining_balance, wilaya_code, desired_model, client_note, ip, created_at
    ) VALUES (?, 'contact', NULL, NULL, NULL, NULL, ?, ?, ?, ?, ?)`,
    args: [
      id,
      data.wilayaCode ?? null,
      data.desiredModel,
      `${data.budget ? `Budget: ${data.budget} | ` : ''}${data.clientNote ?? ''}`.trim(),
      data.ip,
      new Date().toISOString(),
    ],
  });
  return id;
}

export async function getAdminByEmail(
  email: string
): Promise<AdminUserRow | null> {
  const res = await db.execute({
    sql: 'SELECT * FROM admin_users WHERE email = ?',
    args: [email.toLowerCase()],
  });
  const row = res.rows[0];
  return row
    ? mapAdminUserRow(row as unknown as Record<string, unknown>)
    : null;
}

export async function getAdminById(id: string): Promise<AdminUserRow | null> {
  const res = await db.execute({
    sql: 'SELECT * FROM admin_users WHERE id = ?',
    args: [id],
  });
  const row = res.rows[0];
  return row
    ? mapAdminUserRow(row as unknown as Record<string, unknown>)
    : null;
}

export async function recordAdminFailedLogin(
  id: string,
  maxAttempts: number,
  lockDurationMs: number
): Promise<{ failedAttempts: number; lockedUntil: number | null }> {
  const user = await getAdminById(id);
  if (!user) return { failedAttempts: 0, lockedUntil: null };
  const nextAttempts = user.failed_attempts + 1;
  const lockedUntil =
    nextAttempts >= maxAttempts ? Date.now() + lockDurationMs : null;
  await db.execute({
    sql: 'UPDATE admin_users SET failed_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?',
    args: [nextAttempts, lockedUntil, new Date().toISOString(), id],
  });
  return { failedAttempts: nextAttempts, lockedUntil };
}

export async function resetAdminLockout(id: string): Promise<void> {
  await db.execute({
    sql: 'UPDATE admin_users SET failed_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?',
    args: [new Date().toISOString(), id],
  });
}

export async function updateAdminPasswordHash(
  id: string,
  hash: string
): Promise<void> {
  await db.execute({
    sql: 'UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?',
    args: [hash, new Date().toISOString(), id],
  });
}

export async function savePendingTotpSecret(
  id: string,
  secret: string
): Promise<void> {
  await db.execute({
    sql: 'UPDATE admin_users SET pending_totp_secret = ?, updated_at = ? WHERE id = ?',
    args: [secret, new Date().toISOString(), id],
  });
}

export async function activateTotpSecret(
  id: string,
  secret: string
): Promise<void> {
  await db.execute({
    sql: 'UPDATE admin_users SET totp_secret = ?, pending_totp_secret = NULL, totp_enabled = 1, updated_at = ? WHERE id = ?',
    args: [secret, new Date().toISOString(), id],
  });
}

export async function disableTotpSecret(id: string): Promise<void> {
  await db.execute({
    sql: 'UPDATE admin_users SET totp_secret = NULL, pending_totp_secret = NULL, totp_enabled = 0, updated_at = ? WHERE id = ?',
    args: [new Date().toISOString(), id],
  });
}

export async function createPasswordResetToken(
  userId: string,
  tokenHash: string,
  expiresAtMs: number
): Promise<void> {
  await db.execute({
    sql: 'UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL',
    args: [Date.now(), userId],
  });

  await db.execute({
    sql: `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
          VALUES (?, ?, ?, ?, NULL, ?)`,
    args: [
      `rst-${crypto.randomUUID()}`,
      userId,
      tokenHash,
      expiresAtMs,
      new Date().toISOString(),
    ],
  });
}

export async function consumePasswordResetToken(
  tokenHash: string
): Promise<{ ok: true; userId: string } | { ok: false }> {
  const res = await db.execute({
    sql: 'SELECT * FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL',
    args: [tokenHash],
  });
  const raw = res.rows[0] as unknown as Record<string, unknown> | undefined;
  if (!raw) return { ok: false };

  const row: PasswordResetRow = {
    id: String(raw.id),
    user_id: String(raw.user_id),
    token_hash: String(raw.token_hash),
    expires_at: Number(raw.expires_at),
    used_at:
      raw.used_at !== null && raw.used_at !== undefined
        ? Number(raw.used_at)
        : null,
    created_at: String(raw.created_at),
  };

  if (Date.now() > row.expires_at) {
    return { ok: false };
  }

  const update = await db.execute({
    sql: 'UPDATE password_reset_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL',
    args: [Date.now(), row.id],
  });

  if (Number(update.rowsAffected) !== 1) {
    return { ok: false };
  }
  return { ok: true, userId: row.user_id };
}

export async function insertSecurityLog(
  entry: Omit<SecurityLogRow, 'id' | 'created_at'>
): Promise<SecurityLogRow> {
  const row: SecurityLogRow = {
    id: `sec-${crypto.randomUUID()}`,
    event_type: entry.event_type,
    severity: entry.severity,
    ip: entry.ip,
    path: entry.path,
    details: entry.details,
    created_at: new Date().toISOString(),
  };
  await db.execute({
    sql: `INSERT INTO security_logs (id, event_type, severity, ip, path, details, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      row.id,
      row.event_type,
      row.severity,
      row.ip,
      row.path,
      row.details,
      row.created_at,
    ],
  });
  return row;
}

export async function getRecentSecurityLogs(
  limit = 50
): Promise<SecurityLogRow[]> {
  const res = await db.execute({
    sql: 'SELECT * FROM security_logs ORDER BY created_at DESC LIMIT ?',
    args: [limit],
  });
  return res.rows.map((r) => ({
    id: String(r.id),
    event_type: String(r.event_type),
    severity: r.severity as SecurityLogRow['severity'],
    ip: String(r.ip),
    path: String(r.path),
    details: String(r.details),
    created_at: String(r.created_at),
  }));
}

export async function exportFullDatabaseSnapshot(): Promise<{
  format: 'la-suisse-turso-snapshot-v1';
  exportedAt: string;
  tables: {
    admin_users: unknown[];
    password_reset_tokens: unknown[];
    vehicles: unknown[];
    showroom_settings: unknown[];
    inquiries: unknown[];
    security_logs: unknown[];
  };
}> {
  await initDatabase();
  const [adminRes, resetRes, vehiclesRes, settingsRes, inquiriesRes, logsRes] =
    await Promise.all([
      db.execute('SELECT * FROM admin_users'),
      db.execute('SELECT * FROM password_reset_tokens'),
      db.execute('SELECT * FROM vehicles'),
      db.execute('SELECT * FROM showroom_settings'),
      db.execute('SELECT * FROM inquiries'),
      db.execute('SELECT * FROM security_logs'),
    ]);

  return {
    format: 'la-suisse-turso-snapshot-v1',
    exportedAt: new Date().toISOString(),
    tables: {
      admin_users: adminRes.rows,
      password_reset_tokens: resetRes.rows,
      vehicles: vehiclesRes.rows,
      showroom_settings: settingsRes.rows,
      inquiries: inquiriesRes.rows,
      security_logs: logsRes.rows,
    },
  };
}
