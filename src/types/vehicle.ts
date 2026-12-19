export type Language = 'ar' | 'fr';
export type ThemeMode = 'light' | 'dark';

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

export type BudgetTier = 'all' | 'under150' | '150to300' | '300to500' | 'over500';
export type SortOption = 'newest' | 'priceAsc' | 'priceDesc' | 'mileageAsc';

/**
 * Strictly customer-safe public DTO.
 * Never add financial, VIN, supplier, buyer, or internal note fields here.
 */
export interface PublicVehicle {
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

/**
 * Print-ready A4 Showroom Card DTO (strictly excludes purchasePrice, extraCosts,
 * salePrice, vin, supplierName, buyerName, buyerPhone, internalNotes, dateSold).
 */
export interface PrintableVehicle extends PublicVehicle {
  stockCode: string;
  documentStatus: DocumentStatus;
}

/**
 * Private dealership DMS fields stored only inside the AES-GCM encrypted vault.
 */
export interface PrivateVehicleRecord {
  id: string;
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

export interface Vehicle extends PublicVehicle, PrivateVehicleRecord {}

export interface SocialLinks {
  facebook: string;
  instagram: string;
  tiktok: string;
  youtube: string;
}

export interface ContactPhone {
  id: string;
  labelAr: string;
  labelFr: string;
  display: string;
  whatsapp: string;
}

export interface ShowroomSettings {
  showSoldOnPublic: boolean;
  showMaintenanceOnPublic: boolean;
}

export interface FilterState {
  search: string;
  vehicleType: VehicleType | 'all';
  budgetTier: BudgetTier;
  maxPrice: number | null;
  origin: VehicleOrigin | 'all';
  transmission: TransmissionType | 'all';
  fuel: FuelType | 'all';
  sort: SortOption;
}

export type AdvisorUseCase = 'city' | 'family' | 'cargo' | 'offroad';
export type AdvisorPriority = 'lowestPrice' | 'economy' | 'comfort' | 'newestLowKm';

export interface AdvisorAnswers {
  desiredCarName: string;
  wilayaCode: string;
  budget: 'under150' | '150to300' | '300to500' | 'open';
  useCase: AdvisorUseCase;
  priority: AdvisorPriority;
}

export interface EncryptedVaultEnvelope {
  v: 1;
  salt: string;
  iv: string;
  ciphertext: string;
}

export interface AdminAuthConfig {
  saltHex: string;
  pinHashHex: string;
  updatedAt: string;
}

export interface AdminLockoutState {
  failedAttempts: number;
  lockedUntil: number | null;
}

export interface AdminSessionState {
  authenticatedAt: number;
  lastActivityAt: number;
}
