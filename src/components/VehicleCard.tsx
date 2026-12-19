import { motion } from 'framer-motion';
import {
  Calendar,
  Cog,
  Eye,
  Fuel,
  Gauge,
  GitCompareArrows,
  Heart,
  Play,
} from 'lucide-react';
import SmartImage from './SmartImage';
import { sanitizeExternalUrl } from '../utils/security';
import {
  formatMileage,
  formatMillions,
  formatPriceDZD,
} from '../data/initialVehicles';
import type { Translations } from '../i18n/translations';
import type {
  Language,
  PublicVehicle,
  VehicleStatus,
} from '../types/vehicle';

interface VehicleCardProps {
  vehicle: PublicVehicle;
  lang: Language;
  t: Translations;
  isFavorite: boolean;
  isCompared: boolean;
  canAddToCompare: boolean;
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSelect: (vehicle: PublicVehicle) => void;
}

const STATUS_STYLE: Record<VehicleStatus, string> = {
  available:
    'bg-white/95 text-emerald-700 border-emerald-300 shadow-sm dark:bg-[#09090B]/95 dark:text-emerald-300 dark:border-emerald-500/50',
  new:
    'bg-white/95 text-sky-700 border-sky-300 shadow-sm dark:bg-[#09090B]/95 dark:text-sky-300 dark:border-sky-400/55',
  reserved:
    'bg-white/95 text-amber-700 border-amber-300 shadow-sm dark:bg-[#09090B]/95 dark:text-amber-300 dark:border-amber-500/50',
  maintenance:
    'bg-white/95 text-purple-700 border-purple-300 shadow-sm dark:bg-[#09090B]/95 dark:text-purple-300 dark:border-purple-500/50',
  sold:
    'bg-white/95 text-slate-700 border-slate-300 shadow-sm dark:bg-[#09090B]/95 dark:text-zinc-300 dark:border-zinc-600',
};

const STATUS_DOT: Record<VehicleStatus, string> = {
  available: 'bg-emerald-500',
  new: 'bg-sky-500',
  reserved: 'bg-amber-500',
  maintenance: 'bg-purple-500',
  sold: 'bg-slate-400',
};

export default function VehicleCard({
  vehicle,
  lang,
  t,
  isFavorite,
  isCompared,
  canAddToCompare,
  onToggleFavorite,
  onToggleCompare,
  onSelect,
}: VehicleCardProps) {
  const priceText = formatPriceDZD(vehicle.price, lang);
  const millionsText = formatMillions(vehicle.price, lang);
  const mileageText = formatMileage(vehicle.mileage, lang);
  const safeVideoUrl = sanitizeExternalUrl(vehicle.videoUrl);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] shadow-card dark:shadow-none transition-all duration-300 hover:border-[#B89328]/60 dark:hover:border-[#D4AF37]/50 hover:shadow-luxury dark:hover:shadow-luxury-dark"
    >
      {/* Image Frame */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-[#0D0D10]">
        <button
          type="button"
          onClick={() => onSelect(vehicle)}
          className="block h-full w-full text-start focus:outline-none"
        >
          <SmartImage
            src={vehicle.image}
            alt={vehicle.name}
            className="h-full w-full"
            imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </button>

        {/* Status Pill */}
        <span
          className={`absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold backdrop-blur-md ${
            STATUS_STYLE[vehicle.status]
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[vehicle.status]}`} />
          {t.card.statuses[vehicle.status]}
        </span>

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={() => onToggleFavorite(vehicle.id)}
          title={isFavorite ? t.card.favoriteRemove : t.card.favoriteAdd}
          aria-label={isFavorite ? t.card.favoriteRemove : t.card.favoriteAdd}
          className="absolute top-3 end-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 dark:border-white/25 bg-white/95 dark:bg-[#121216]/95 text-[#0F172A] dark:text-white shadow-md transition-transform hover:scale-105 active:scale-[0.95]"
        >
          <Heart
            className={`h-4 w-4 ${
              isFavorite ? 'fill-rose-500 text-rose-500' : ''
            }`}
            strokeWidth={1.6}
          />
        </button>

        {/* Optional Social Video Badge */}
        {safeVideoUrl && (
          <a
            href={safeVideoUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 dark:border-white/20 bg-white/95 dark:bg-[#09090B]/95 px-3 py-1 text-[11px] font-bold text-[#0F172A] dark:text-[#F8FAFC] shadow-sm transition-colors hover:border-[#B89328] hover:text-[#B89328] dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37]"
          >
            <Play
              className="h-3 w-3 fill-current text-[#B89328] dark:text-[#D4AF37]"
              strokeWidth={1.6}
            />
            <span>{t.card.videoBadge}</span>
          </a>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Small Type & Origin Tags */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          <span className="rounded-lg bg-[#B89328]/10 dark:bg-[#D4AF37]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#9A7A1F] dark:text-[#F2E3AE]">
            {t.filters.vehicleTypes[vehicle.vehicleType]}
          </span>
          <span className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-2.5 py-0.5 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
            {t.filters.origins[vehicle.origin]}
          </span>
        </div>

        {/* Title */}
        <h3
          onClick={() => onSelect(vehicle)}
          className="cursor-pointer font-display text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC] transition-colors group-hover:text-[#B89328] dark:group-hover:text-[#D4AF37]"
        >
          {vehicle.name}
        </h3>

        {/* Price Row */}
        <div className="mt-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3.5 py-2.5 flex items-baseline justify-between gap-2">
          <span className="font-display text-xl font-black text-[#B89328] dark:text-[#D4AF37]">
            {priceText}
          </span>
          <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
            ({millionsText})
          </span>
        </div>

        {/* Minimalist Spec Strip */}
        <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8F9FA] dark:bg-white/[0.03] px-2.5 py-2 border border-[#E2E8F0]/70 dark:border-white/[0.05]">
            <Calendar className="h-3.5 w-3.5 text-[#B89328] dark:text-[#D4AF37] shrink-0" strokeWidth={1.6} />
            <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              {vehicle.year}
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8F9FA] dark:bg-white/[0.03] px-2.5 py-2 border border-[#E2E8F0]/70 dark:border-white/[0.05]">
            <Gauge className="h-3.5 w-3.5 text-[#B89328] dark:text-[#D4AF37] shrink-0" strokeWidth={1.6} />
            <span className="truncate font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              {mileageText}
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8F9FA] dark:bg-white/[0.03] px-2.5 py-2 border border-[#E2E8F0]/70 dark:border-white/[0.05]">
            <Cog className="h-3.5 w-3.5 text-[#B89328] dark:text-[#D4AF37] shrink-0" strokeWidth={1.6} />
            <span className="truncate font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              {t.filters.transmissions[vehicle.transmission]}
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8F9FA] dark:bg-white/[0.03] px-2.5 py-2 border border-[#E2E8F0]/70 dark:border-white/[0.05]">
            <Fuel className="h-3.5 w-3.5 text-[#B89328] dark:text-[#D4AF37] shrink-0" strokeWidth={1.6} />
            <span className="truncate font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              {t.filters.fuels[vehicle.fuel]}
            </span>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="mt-auto pt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect(vehicle)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl gold-gradient-bg px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white dark:text-[#09090B] transition-all hover:opacity-95 active:scale-[0.98]"
          >
            <Eye className="h-4 w-4" strokeWidth={1.6} />
            <span>{t.card.details}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(vehicle.id)}
            disabled={!isCompared && !canAddToCompare}
            title={
              !isCompared && !canAddToCompare
                ? t.card.compareMaxReached
                : isCompared
                ? t.card.compareRemove
                : t.card.compareAdd
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all active:scale-[0.98] ${
              isCompared
                ? 'border-[#B89328] dark:border-[#D4AF37] bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#9A7A1F] dark:text-[#F2E3AE]'
                : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#475569] dark:text-[#94A3B8] hover:border-[#B89328]/50 disabled:opacity-45 disabled:cursor-not-allowed'
            }`}
          >
            <GitCompareArrows className="h-4 w-4" strokeWidth={1.6} />
            <span>{isCompared ? t.card.compareRemove : t.card.compareAdd}</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
