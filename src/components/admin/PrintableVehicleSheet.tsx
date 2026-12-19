import { Printer, X } from 'lucide-react';
import BrandLogo from '../BrandLogo';
import SmartImage from '../SmartImage';
import {
  BUSINESS_INFO,
  formatMileage,
  formatMillions,
  formatPriceDZD,
} from '../../data/initialVehicles';
import type { Translations } from '../../i18n/translations';
import type { Language, PrintableVehicle } from '../../types/vehicle';

interface PrintableVehicleSheetProps {
  vehicle: PrintableVehicle | null;
  lang: Language;
  t: Translations;
  onClose: () => void;
}

/**
 * Print-ready A4 Showroom Window Sheet.
 * Receives PublicVehicle only so private purchasePrice/profit/VIN/buyer fields are never exposed.
 */
export default function PrintableVehicleSheet({
  vehicle,
  lang,
  t,
  onClose,
}: PrintableVehicleSheetProps) {
  if (!vehicle) return null;

  const publicNotes = lang === 'fr' ? vehicle.notesFr : vehicle.notesAr;
  const specs = [
    { label: t.card.specs.stockCode, value: vehicle.stockCode },
    { label: t.card.specs.year, value: String(vehicle.year) },
    { label: t.card.specs.mileage, value: formatMileage(vehicle.mileage, lang) },
    { label: t.card.specs.type, value: t.filters.vehicleTypes[vehicle.vehicleType] },
    { label: t.card.specs.origin, value: t.filters.origins[vehicle.origin] },
    { label: t.card.specs.engine, value: vehicle.engine },
    { label: t.card.specs.transmission, value: t.filters.transmissions[vehicle.transmission] },
    { label: t.card.specs.fuel, value: t.filters.fuels[vehicle.fuel] },
    { label: t.card.specs.color, value: vehicle.color },
    { label: t.card.specs.documents, value: t.card.documentStatuses[vehicle.documentStatus] },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
      <div
        onClick={onClose}
        className="no-print fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
      />

      <div
        id="printable-vehicle-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t.admin.printSheet.title}
        className="relative z-10 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white text-[#0F172A] p-6 sm:p-8 shadow-luxury"
      >
        {/* Screen-only Print Toolbar */}
        <div className="no-print flex items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200">
          <span className="font-display text-sm font-bold text-slate-600">
            {t.admin.printSheet.title}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B89328] hover:bg-[#9A7A1F] px-4 py-2 text-xs font-bold text-white"
            >
              <Printer className="h-4 w-4" strokeWidth={1.6} />
              <span>{t.admin.printSheet.printBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.admin.printSheet.close}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Printable Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b-2 border-[#B89328]">
          <BrandLogo lang={lang} />
          <div className="text-end text-xs text-slate-600 space-y-0.5">
            <div className="font-display font-bold text-slate-900">
              {t.brand.address}
            </div>
            <div dir="ltr" className="font-bold text-[#9A7A1F]">
              {BUSINESS_INFO.phoneDisplay}
            </div>
            <div>{t.admin.printSheet.showroomTag}</div>
          </div>
        </div>

        {/* Title & Price */}
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <span className="inline-block rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-mono font-bold text-slate-700">
              {vehicle.stockCode}
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-black text-slate-900">
              {vehicle.name} ({vehicle.year})
            </h2>
          </div>
          <div className="text-end rounded-xl border border-[#B89328]/40 bg-[#FAF7EE] px-4 py-2.5">
            <span className="block text-[11px] font-bold text-slate-600">
              {t.admin.printSheet.priceLabel}
            </span>
            <span className="font-display text-2xl font-black text-[#9A7A1F]">
              {formatPriceDZD(vehicle.price, lang)}
            </span>
            <span className="block text-xs font-bold text-slate-600">
              ({formatMillions(vehicle.price, lang)})
            </span>
          </div>
        </div>

        {/* Vehicle Photo */}
        <div className="mt-5 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200">
          <SmartImage
            src={vehicle.image}
            alt={vehicle.name}
            loading="eager"
            className="h-full w-full"
          />
        </div>

        {/* Specs Grid */}
        <div className="mt-6">
          <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-[#9A7A1F] mb-3">
            {t.admin.printSheet.specsHeading}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {specs.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2.5"
              >
                <span className="block text-[10px] font-semibold text-slate-500">
                  {item.label}
                </span>
                <strong className="mt-0.5 block text-xs font-bold text-slate-900">
                  {item.value}
                </strong>
              </div>
            ))}
          </div>
        </div>

        {/* Public Notes */}
        {publicNotes && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="font-display text-xs font-bold text-slate-700 mb-1">
              {t.admin.printSheet.notesHeading}
            </h4>
            <p className="text-xs leading-relaxed text-slate-700">{publicNotes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-200 text-center text-xs font-semibold text-slate-500">
          {t.admin.printSheet.footerNotice}
        </div>
      </div>
    </div>
  );
}
