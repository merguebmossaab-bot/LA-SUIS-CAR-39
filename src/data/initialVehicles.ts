import type {
  ContactPhone,
  Language,
  Vehicle,
} from '../types/vehicle';

export const BUSINESS_INFO = {
  nameAr: 'معرض لاسويس للسيارات',
  nameFr: 'La Suisse Automobiles',
  categoryAr: 'تاجر سيارات وشاحنات',
  categoryFr: 'Concessionnaire Automobile & Poids Lourds',
  addressAr: '9V36+FX4، الوادي، الجزائر',
  addressFr: '9V36+FX4, El Oued, Algérie',
  phoneDisplay: '0540 40 07 21',
  phoneHref: 'tel:+213540400721',
  whatsappBase: 'https://wa.me/213540400721',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=9V36%2BFX4%20El%20Oued%20Algeria',
  heroImage:
    'https://images.unsplash.com/photo-1762195341673-292d4ca18d81?auto=format&fit=crop&w=1800&q=85',
  heroFallback:
    'https://images.unsplash.com/photo-1776102669015-21d5f6c0cdf8?auto=format&fit=crop&w=1800&q=85',
};

export const DEFAULT_CONTACT_PHONES: ContactPhone[] = [
  {
    id: 'phone-primary',
    labelAr: 'الرقم الرئيسي والمبيعات',
    labelFr: 'Ligne principale & Ventes',
    display: '0540 40 07 21',
    whatsapp: '213540400721',
  },
];

export function normalizeTelHref(displayOrRaw: string): string {
  const digits = displayOrRaw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return `tel:${digits}`;
  if (digits.startsWith('0')) return `tel:+213${digits.slice(1)}`;
  if (digits.startsWith('213')) return `tel:+${digits}`;
  return `tel:+213${digits}`;
}

export function normalizeWhatsappDigits(displayOrRaw: string): string {
  const digits = displayOrRaw.replace(/\D/g, '');
  if (digits.startsWith('213')) return digits;
  if (digits.startsWith('0')) return `213${digits.slice(1)}`;
  return digits || '213540400721';
}

export function buildWhatsAppUrl(
  message: string,
  whatsappNumber?: string
): string {
  const target = whatsappNumber
    ? normalizeWhatsappDigits(whatsappNumber)
    : '213540400721';
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function formatPriceDZD(price: number, lang: Language): string {
  const num = Number(price) || 0;
  if (lang === 'fr') {
    return `${new Intl.NumberFormat('fr-FR').format(num)} DZD`;
  }
  return `${new Intl.NumberFormat('en-US').format(num)} دج`;
}

export function formatMillions(price: number, lang: Language): string {
  const millions = Math.round((Number(price) || 0) / 10000);
  const formatted =
    lang === 'fr'
      ? new Intl.NumberFormat('fr-FR').format(millions)
      : new Intl.NumberFormat('en-US').format(millions);
  return lang === 'fr' ? `${formatted} M` : `${formatted} مليون`;
}

export function formatMileage(km: number, lang: Language): string {
  const num = Number(km) || 0;
  if (lang === 'fr') {
    return `${new Intl.NumberFormat('fr-FR').format(num)} km`;
  }
  return `${new Intl.NumberFormat('en-US').format(num)} كم`;
}

export function generateNextStockCode(existing: Vehicle[]): string {
  const year = new Date().getFullYear();
  let maxNum = 0;
  for (const v of existing) {
    const match = v.stockCode?.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = String(maxNum + 1).padStart(3, '0');
  return `LSC-${year}-${next}`;
}

export function getDaysInStock(dateAdded: string, dateSold?: string): number {
  const start = new Date(dateAdded).getTime();
  if (Number.isNaN(start)) return 0;
  const end = dateSold ? new Date(dateSold).getTime() : Date.now();
  if (Number.isNaN(end)) return 0;
  return Math.max(0, Math.floor((end - start) / (1000 * 60 * 60 * 24)));
}

import { sanitizePublicVehicle } from '../utils/sanitizePublicVehicle';

export const toPublicVehicle = sanitizePublicVehicle;

export function migrateVehicle(
  raw: Partial<Vehicle>,
  index: number
): Vehicle {
  const price = Number(raw.price) || 2000000;
  const defaultCode = `LSC-2026-${String(index + 1).padStart(3, '0')}`;
  return {
    id: raw.id || `vehicle-${index + 1}`,
    stockCode: raw.stockCode || defaultCode,
    name: raw.name || 'Vehicle',
    year: Number(raw.year) || 2024,
    price,
    vehicleType: raw.vehicleType || 'car',
    origin: raw.origin || 'european',
    transmission: raw.transmission || 'automatic',
    fuel: raw.fuel || 'diesel',
    mileage: Number(raw.mileage) || 0,
    engine: raw.engine || '1.6L',
    color: raw.color || 'أبيض / Blanc',
    status: raw.status || 'available',
    documentStatus: raw.documentStatus || 'carte_grise_ready',
    image:
      raw.image ||
      'https://images.unsplash.com/photo-1605475300127-0a31e8273bc2?auto=format&fit=crop&w=1200&q=85',
    videoUrl: raw.videoUrl,
    notesAr: raw.notesAr || '',
    notesFr: raw.notesFr || '',
    vin: raw.vin || '',
    purchasePrice:
      typeof raw.purchasePrice === 'number'
        ? raw.purchasePrice
        : Math.round(price * 0.86),
    extraCosts: typeof raw.extraCosts === 'number' ? raw.extraCosts : 45000,
    salePrice:
      typeof raw.salePrice === 'number' ? raw.salePrice : undefined,
    supplierName: raw.supplierName || '',
    dateAdded: raw.dateAdded || '2026-12-01',
    dateSold: raw.dateSold,
    internalNotes: raw.internalNotes || '',
    buyerName: raw.buyerName,
    buyerPhone: raw.buyerPhone,
  };
}

export const INITIAL_VEHICLES: Vehicle[] = [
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
    internalNotes: 'تم تغيير طقم الفرامل وتلميع الهيكل. السعر النهائي المقبول 131 مليون.',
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
      'شبه جديدة (1,200 كم فقط)، شاشة رقمية، كاميرا خلفية، فتحة سقف، وتكييف قوي ملائم لأجواء الجنوب.',
    notesFr:
      'Quasi neuve (1 200 km), écran digital, caméra de recul, toit ouvrant et climatisation performante adaptée au climat du Sud.',
    internalNotes: 'سيارة شبه جديدة بضمان الوكالة، تم فحصها بالكامل.',
  },
  {
    id: 'jac-n55-2023',
    stockCode: 'LSC-2026-004',
    vin: 'LJ11RDBD1P1093812',
    name: 'JAC N55 Commercial Truck',
    year: 2023,
    price: 4600000,
    purchasePrice: 4120000,
    extraCosts: 85000,
    vehicleType: 'truck',
    origin: 'chinese',
    transmission: 'manual',
    fuel: 'diesel',
    mileage: 18500,
    engine: '2.8L Turbo Diesel 120ch',
    color: 'أبيض / Blanc',
    status: 'available',
    documentStatus: 'grey_card_pending',
    supplierName: 'شركة نقل تجارية — ورقلة',
    dateAdded: '2026-11-10',
    image:
      'https://images.unsplash.com/photo-1768930306127-fc99746b2643?auto=format&fit=crop&w=1200&q=85',
    notesAr:
      'شاحنة تجارية قوية بمحرك ديزل تيربو، هيكل صلب وجاهزة لنقل الأحمال الثقيلة بين الولايات.',
    notesFr:
      'Camion commercial robuste équipé d’un moteur Turbo Diesel coupleux, châssis renforcé et prêt pour le transport inter-wilayas.',
    internalNotes: 'متابعة ملف تحويل البطاقة الرمادية لدى مصالح ورقلة خلال أسبوع.',
  },
  {
    id: 'hyundai-tucson-2022',
    stockCode: 'LSC-2026-005',
    vin: 'TMAJC81VGNJ284519',
    name: 'Hyundai Tucson',
    year: 2022,
    price: 4950000,
    purchasePrice: 4450000,
    extraCosts: 65000,
    vehicleType: 'suv',
    origin: 'asian',
    transmission: 'automatic',
    fuel: 'diesel',
    mileage: 34000,
    engine: '1.6 CRDi 136ch',
    color: 'أبيض لؤلؤي / Blanc Nacré',
    status: 'available',
    documentStatus: 'carte_grise_ready',
    supplierName: 'استيراد مباشر — الجزائر العاصمة',
    dateAdded: '2026-12-03',
    image:
      'https://images.unsplash.com/photo-1646728502468-06d9c7b3c2c2?auto=format&fit=crop&w=1200&q=85',
    videoUrl: 'https://www.facebook.com/lasuisseautomobiles',
    notesAr:
      'محرك ديزل CRDi اقتصادي وقوي، مجهزة بالكامل مع سجل صيانة دقيق وفحص شامل في المعرض.',
    notesFr:
      'Motorisation Diesel CRDi reconnue pour sa sobriété, finition riche avec carnet d’entretien suivi et contrôle technique complet.',
    internalNotes: 'تبديل زيت القير والفلتر الأصلي عند الوصول.',
  },
  {
    id: 'vw-golf-8-rline-2023',
    stockCode: 'LSC-2026-006',
    vin: 'WVWZZZCDZPW091427',
    name: 'Volkswagen Golf 8 R-Line',
    year: 2023,
    price: 6800000,
    purchasePrice: 6150000,
    extraCosts: 95000,
    vehicleType: 'car',
    origin: 'european',
    transmission: 'automatic',
    fuel: 'diesel',
    mileage: 18500,
    engine: '2.0 TDI 150ch DSG7',
    color: 'أبيض نقي / Blanc Pur',
    status: 'available',
    documentStatus: 'customs_cleared',
    supplierName: 'شريك استيراد — جنيف',
    dateAdded: '2026-12-08',
    image:
      'https://images.unsplash.com/photo-1605475300127-0a31e8273bc2?auto=format&fit=crop&w=1200&q=85',
    videoUrl: 'https://www.youtube.com/@lasuisseautomobiles',
    notesAr:
      'نسخة R-Line الأصلية، أضواء Matrix LED، سقف بانورامي، مقصورة رقمية كاملة دون أي صبغ.',
    notesFr:
      'Finition R-Line d’origine, feux Matrix LED IQ.Light, toit ouvrant panoramique, Digital Cockpit et peinture 100% d’origine.',
    internalNotes: 'مجمركة بالكامل D10 صافية، مطلوب فحص نهائي عند التسليم.',
  },
  {
    id: 'peugeot-partner-2022',
    stockCode: 'LSC-2026-007',
    vin: 'VF3EF9HC8NJ512084',
    name: 'Peugeot Partner Utility',
    year: 2022,
    price: 2650000,
    purchasePrice: 2350000,
    extraCosts: 45000,
    vehicleType: 'utility',
    origin: 'european',
    transmission: 'manual',
    fuel: 'diesel',
    mileage: 42000,
    engine: '1.6 HDi 92ch',
    color: 'أبيض / Blanc Banquise',
    status: 'available',
    documentStatus: 'carte_grise_ready',
    supplierName: 'مؤسسة توزيع — الوادي',
    dateAdded: '2026-11-28',
    image:
      'https://images.unsplash.com/photo-1768393775846-6d0bd756a847?auto=format&fit=crop&w=1200&q=85',
    notesAr:
      'سيارة نفعية عملية جداً للتوزيع والمهنيين، محرك 1.6 HDi معروف بالصلابة والاقتصاد في الوقود.',
    notesFr:
      'Utilitaire polyvalent idéal pour les professionnels et la distribution, moteur 1.6 HDi réputé pour sa robustesse et sa sobriété.',
    internalNotes: 'أربع عجلات جديدة + مراجعة كهربائية شاملة.',
  },
  {
    id: 'toyota-hilux-4x4-2024',
    stockCode: 'LSC-2026-008',
    vin: 'AHTKB3CD502981430',
    name: 'Toyota Hilux 4x4',
    year: 2024,
    price: 8900000,
    purchasePrice: 8050000,
    extraCosts: 120000,
    vehicleType: 'suv',
    origin: 'asian',
    transmission: 'automatic',
    fuel: 'diesel',
    mileage: 5500,
    engine: '2.4L D-4D 150ch 4x4',
    color: 'أبيض / Blanc Super',
    status: 'new',
    documentStatus: 'customs_cleared',
    supplierName: 'شريك خليجي — دبي',
    dateAdded: '2026-12-14',
    image:
      'https://images.unsplash.com/photo-1758393605683-e28bb39d8917?auto=format&fit=crop&w=1200&q=85',
    videoUrl: 'https://www.instagram.com/lasuisseautomobiles',
    notesAr:
      'أسطورة الدفع الرباعي والاعتمادية في الصحراء والطرق الوعرة، شبه جديدة بـ 5,500 كم فقط مع قير أوتوماتيك.',
    notesFr:
      'Référence absolue de robustesse 4x4 sur route et piste saharienne. État proche du neuf (5 500 km) en boîte automatique.',
    internalNotes: 'تم تركيب حماية سفلية للصحراء وتنظيف النانو سيراميك.',
  },
];
