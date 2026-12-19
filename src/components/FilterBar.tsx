import { motion } from 'framer-motion';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { formatMillions, formatPriceDZD } from '../data/initialVehicles';
import type { Translations } from '../i18n/translations';
import type {
  BudgetTier,
  FilterState,
  FuelType,
  Language,
  SortOption,
  TransmissionType,
  VehicleOrigin,
  VehicleType,
} from '../types/vehicle';

interface FilterBarProps {
  lang: Language;
  t: Translations;
  filters: FilterState;
  dynamicMaxPrice: number;
  onUpdateFilter: <K extends keyof FilterState>(
    key: K,
    value: FilterState[K]
  ) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  shownCount: number;
  totalCount: number;
}

const MIN_BUDGET_SLIDER = 1500000;

const VEHICLE_TYPE_OPTIONS: Array<VehicleType | 'all'> = [
  'all',
  'car',
  'utility',
  'truck',
  'suv',
];

const BUDGET_OPTIONS: BudgetTier[] = [
  'all',
  'under150',
  '150to300',
  '300to500',
  'over500',
];

const ORIGIN_OPTIONS: Array<VehicleOrigin | 'all'> = [
  'all',
  'chinese',
  'european',
  'asian',
];

const TRANSMISSION_OPTIONS: Array<TransmissionType | 'all'> = [
  'all',
  'automatic',
  'manual',
];

const FUEL_OPTIONS: Array<FuelType | 'all'> = [
  'all',
  'petrol',
  'diesel',
  'hybrid',
];

const SORT_OPTIONS: SortOption[] = [
  'newest',
  'priceAsc',
  'priceDesc',
  'mileageAsc',
];

export default function FilterBar({
  lang,
  t,
  filters,
  dynamicMaxPrice,
  onUpdateFilter,
  onResetFilters,
  hasActiveFilters,
  shownCount,
  totalCount,
}: FilterBarProps) {
  const effectiveMax = Math.max(MIN_BUDGET_SLIDER, dynamicMaxPrice);
  const currentMaxPrice =
    filters.maxPrice !== null ? filters.maxPrice : effectiveMax;

  const handleSliderChange = (val: number) => {
    const numeric = Number(val) || MIN_BUDGET_SLIDER;
    onUpdateFilter('maxPrice', numeric >= effectiveMax ? null : numeric);
  };

  const handleNumericInput = (raw: string) => {
    if (raw.trim() === '') {
      onUpdateFilter('maxPrice', null);
      return;
    }
    const parsed = Math.max(0, Number(raw) || 0);
    onUpdateFilter('maxPrice', parsed);
  };

  return (
    <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-5 sm:p-6 shadow-card space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B89328]/10 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {t.filters.title}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {t.filters.resultsCount(shownCount, totalCount)}
            </p>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#B89328]/35 dark:border-[#D4AF37]/35 bg-[#B89328]/10 dark:bg-[#D4AF37]/10 px-3.5 py-2 text-xs font-bold text-[#9A7A1F] dark:text-[#F2E3AE] transition-colors hover:bg-[#B89328]/20 active:scale-[0.98]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.filters.reset}</span>
          </button>
        )}
      </div>

      {/* Row 1: Vehicle Type Sliding Tabs */}
      <div>
        <span className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-2">
          {t.filters.vehicleTypeLabel}
        </span>
        <div className="flex flex-wrap gap-2">
          {VEHICLE_TYPE_OPTIONS.map((typeKey) => {
            const active = filters.vehicleType === typeKey;
            return (
              <button
                key={typeKey}
                type="button"
                onClick={() => onUpdateFilter('vehicleType', typeKey)}
                className={`relative rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors active:scale-[0.98] ${
                  active
                    ? 'text-white dark:text-[#09090B] font-bold'
                    : 'border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeVehicleTypeTab"
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 rounded-xl gold-gradient-bg shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {t.filters.vehicleTypes[typeKey]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Budget Tier Chips & Origin Chips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div>
          <span className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-2">
            {t.filters.budgetLabel}
          </span>
          <div className="flex flex-wrap gap-2">
            {BUDGET_OPTIONS.map((budgetKey) => {
              const active = filters.budgetTier === budgetKey;
              return (
                <button
                  key={budgetKey}
                  type="button"
                  onClick={() => onUpdateFilter('budgetTier', budgetKey)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.98] ${
                    active
                      ? 'border border-[#B89328] dark:border-[#D4AF37] bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#9A7A1F] dark:text-[#F2E3AE] font-bold'
                      : 'border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#475569] dark:text-[#94A3B8] hover:border-[#B89328]/50'
                  }`}
                >
                  {t.filters.budgetTiers[budgetKey]}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-2">
            {t.filters.originLabel}
          </span>
          <div className="flex flex-wrap gap-2">
            {ORIGIN_OPTIONS.map((originKey) => {
              const active = filters.origin === originKey;
              return (
                <button
                  key={originKey}
                  type="button"
                  onClick={() => onUpdateFilter('origin', originKey)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.98] ${
                    active
                      ? 'border border-[#B89328] dark:border-[#D4AF37] bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#9A7A1F] dark:text-[#F2E3AE] font-bold'
                      : 'border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#475569] dark:text-[#94A3B8] hover:border-[#B89328]/50'
                  }`}
                >
                  {t.filters.origins[originKey]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2.5: Interactive Custom Price Range Slider + Numeric Input (starting at 1,500,000 DZD) */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="custom-price-slider"
            className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {t.filters.customPriceLabel}
          </label>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#475569] dark:text-[#94A3B8]">
              {t.filters.customPriceUpTo}
            </span>
            <span className="font-display font-black text-[#B89328] dark:text-[#D4AF37]">
              {formatPriceDZD(currentMaxPrice, lang)}
            </span>
            <span className="text-[#475569] dark:text-[#94A3B8]">
              ({formatMillions(currentMaxPrice, lang)})
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-8 flex items-center gap-3">
            <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
              {formatPriceDZD(MIN_BUDGET_SLIDER, lang)}
            </span>
            <input
              id="custom-price-slider"
              type="range"
              min={MIN_BUDGET_SLIDER}
              max={effectiveMax}
              step={50000}
              value={Math.max(
                MIN_BUDGET_SLIDER,
                Math.min(effectiveMax, currentMaxPrice)
              )}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-200 dark:bg-zinc-800 accent-[#B89328] dark:accent-[#D4AF37]"
            />
            <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
              {formatPriceDZD(effectiveMax, lang)}
            </span>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="custom-price-input" className="sr-only">
              {t.filters.customPriceInputLabel}
            </label>
            <input
              id="custom-price-input"
              type="number"
              min={MIN_BUDGET_SLIDER}
              step={50000}
              value={filters.maxPrice !== null ? filters.maxPrice : ''}
              onChange={(e) => handleNumericInput(e.target.value)}
              placeholder={`${t.filters.customPriceInputLabel} (${MIN_BUDGET_SLIDER})`}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Row 3: Transmission, Fuel & Sort Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <div>
          <label
            htmlFor="filter-transmission"
            className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1.5"
          >
            {t.filters.transmissionLabel}
          </label>
          <select
            id="filter-transmission"
            value={filters.transmission}
            onChange={(e) =>
              onUpdateFilter(
                'transmission',
                e.target.value as TransmissionType | 'all'
              )
            }
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
          >
            {TRANSMISSION_OPTIONS.map((key) => (
              <option key={key} value={key}>
                {t.filters.transmissions[key]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-fuel"
            className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1.5"
          >
            {t.filters.fuelLabel}
          </label>
          <select
            id="filter-fuel"
            value={filters.fuel}
            onChange={(e) =>
              onUpdateFilter('fuel', e.target.value as FuelType | 'all')
            }
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
          >
            {FUEL_OPTIONS.map((key) => (
              <option key={key} value={key}>
                {t.filters.fuels[key]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-sort"
            className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1.5"
          >
            {t.filters.sortLabel}
          </label>
          <select
            id="filter-sort"
            value={filters.sort}
            onChange={(e) =>
              onUpdateFilter('sort', e.target.value as SortOption)
            }
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
          >
            {SORT_OPTIONS.map((key) => (
              <option key={key} value={key}>
                {t.filters.sorts[key]}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
