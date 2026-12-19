import type {
  PrintableVehicle,
  PrivateVehicleRecord,
  PublicVehicle,
  Vehicle,
} from '../types/vehicle';
import {
  DEFAULT_SAFE_VEHICLE_IMAGE,
  sanitizeExternalUrl,
  sanitizeImageUrl,
} from './security';

/**
 * Strict customer-safe DTO sanitizer.
 * Outputs ONLY public-facing vehicle attributes; private DMS fields
 * (purchasePrice, extraCosts, salePrice, vin, supplierName, buyerName,
 * buyerPhone, internalNotes, dateSold, stockCode, documentStatus) are
 * never attached.
 */
export function sanitizePublicVehicle(
  vehicle: Vehicle | PublicVehicle
): PublicVehicle {
  const safeImage =
    sanitizeImageUrl(vehicle.image) || DEFAULT_SAFE_VEHICLE_IMAGE;
  const safeVideo = vehicle.videoUrl
    ? sanitizeExternalUrl(vehicle.videoUrl)
    : '';

  const dto: PublicVehicle = {
    id: String(vehicle.id),
    name: String(vehicle.name || ''),
    year: Number(vehicle.year) || 2024,
    price: Number(vehicle.price) || 0,
    vehicleType: vehicle.vehicleType,
    origin: vehicle.origin,
    transmission: vehicle.transmission,
    fuel: vehicle.fuel,
    mileage: Number(vehicle.mileage) || 0,
    engine: String(vehicle.engine || ''),
    color: String(vehicle.color || ''),
    status: vehicle.status,
    image: safeImage,
    notesAr: String(vehicle.notesAr || ''),
    notesFr: String(vehicle.notesFr || ''),
  };

  if (safeVideo) {
    dto.videoUrl = safeVideo;
  }

  return dto;
}

export function sanitizePublicVehicleList(
  vehicles: Array<Vehicle | PublicVehicle>
): PublicVehicle[] {
  return vehicles.map(sanitizePublicVehicle);
}

/**
 * Extracts only private DMS fields for encrypted-at-rest storage (`lsc_private_dms_encrypted`).
 */
export function extractPrivateVehicleRecord(
  vehicle: Vehicle
): PrivateVehicleRecord {
  return {
    id: vehicle.id,
    stockCode: vehicle.stockCode,
    documentStatus: vehicle.documentStatus,
    vin: vehicle.vin,
    purchasePrice: Number(vehicle.purchasePrice) || 0,
    extraCosts: Number(vehicle.extraCosts) || 0,
    salePrice:
      typeof vehicle.salePrice === 'number' ? vehicle.salePrice : undefined,
    supplierName: vehicle.supplierName,
    dateAdded: vehicle.dateAdded,
    dateSold: vehicle.dateSold,
    internalNotes: vehicle.internalNotes,
    buyerName: vehicle.buyerName,
    buyerPhone: vehicle.buyerPhone,
  };
}

/**
 * Builds the Printable A4 Showroom Window Card DTO.
 * Strictly strips financial, VIN, supplier, buyer, and internal note fields.
 */
export function sanitizePrintableVehicle(vehicle: Vehicle): PrintableVehicle {
  return {
    ...sanitizePublicVehicle(vehicle),
    stockCode: vehicle.stockCode,
    documentStatus: vehicle.documentStatus,
  };
}
