import { AnimatePresence, motion } from 'framer-motion';
import { GitCompareArrows, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { PublicVehicle } from '../types/vehicle';

interface CompareBarProps {
  vehicles: PublicVehicle[];
  t: Translations;
  onOpenCompare: () => void;
  onClearCompare: () => void;
}

export default function CompareBar({
  vehicles,
  t,
  onOpenCompare,
  onClearCompare,
}: CompareBarProps) {
  if (vehicles.length < 2) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="fixed bottom-4 inset-x-0 z-30 flex justify-center px-4 pointer-events-none"
      >
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-[#B89328]/45 dark:border-[#D4AF37]/45 bg-white/95 dark:bg-[#121216]/95 backdrop-blur-xl px-4 py-3 shadow-luxury dark:shadow-luxury-dark">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            <GitCompareArrows
              className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37]"
              strokeWidth={1.6}
            />
            <span>{t.compare.barText(vehicles.length)}</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            {vehicles.map((v) => (
              <span
                key={v.id}
                className="rounded-lg bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E2E8F0] dark:border-white/[0.08] px-2 py-1"
              >
                {v.name}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenCompare}
            className="rounded-xl gold-gradient-bg px-4 py-2 text-xs sm:text-sm font-bold text-white dark:text-[#09090B] active:scale-[0.98]"
          >
            {t.compare.openModal}
          </button>

          <button
            type="button"
            onClick={onClearCompare}
            aria-label={t.compare.clearAll}
            title={t.compare.clearAll}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] text-[#475569] dark:text-[#94A3B8] hover:text-red-500"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
