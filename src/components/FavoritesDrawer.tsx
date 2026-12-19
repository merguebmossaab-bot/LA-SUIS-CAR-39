import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Trash2, X } from 'lucide-react';
import SmartImage from './SmartImage';
import { formatMillions, formatPriceDZD } from '../data/initialVehicles';
import type { Translations } from '../i18n/translations';
import type { Language, PublicVehicle } from '../types/vehicle';

interface FavoritesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  favorites: PublicVehicle[];
  lang: Language;
  t: Translations;
  onRemoveFavorite: (id: string) => void;
  onSelectVehicle: (vehicle: PublicVehicle) => void;
}

export default function FavoritesDrawer({
  isOpen,
  onClose,
  favorites,
  lang,
  t,
  onRemoveFavorite,
  onSelectVehicle,
}: FavoritesDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm"
        />

        <motion.aside
          initial={{ x: lang === 'ar' ? '-100%' : '100%' }}
          animate={{ x: 0 }}
          exit={{ x: lang === 'ar' ? '-100%' : '100%' }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={t.favorites.title}
          className="relative z-10 flex h-full w-full max-w-md flex-col border-s border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] shadow-luxury dark:shadow-luxury-dark"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-white/[0.08] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <Heart className="h-5 w-5 text-rose-500 fill-rose-500" strokeWidth={1.6} />
              <div>
                <h2 className="font-display text-base font-black text-[#0F172A] dark:text-[#F8FAFC]">
                  {t.favorites.title} ({favorites.length})
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  {t.favorites.subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.favorites.close}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] text-[#475569] dark:text-[#94A3B8]"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {favorites.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-500">
                  <Heart className="h-6 w-6" strokeWidth={1.6} />
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {t.favorites.emptyTitle}
                </h3>
                <p className="mt-1 max-w-xs text-xs text-[#475569] dark:text-[#94A3B8]">
                  {t.favorites.emptyDesc}
                </p>
              </div>
            ) : (
              favorites.map((car) => (
                <div
                  key={car.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-3"
                >
                  <SmartImage
                    src={car.image}
                    alt={car.name}
                    className="h-16 w-24 shrink-0 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08]"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {car.name}
                    </h4>
                    <div className="text-xs font-extrabold text-[#B89328] dark:text-[#D4AF37]">
                      {formatPriceDZD(car.price, lang)}
                    </div>
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {car.year} • {formatMillions(car.price, lang)}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectVehicle(car);
                      }}
                      className="rounded-lg gold-gradient-bg px-2.5 py-1.5 text-[11px] font-bold text-white dark:text-[#09090B]"
                    >
                      {t.favorites.viewDetails}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFavorite(car.id)}
                      aria-label={t.favorites.remove}
                      className="inline-flex items-center justify-center rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-2.5 py-1 text-[11px] font-semibold text-red-600 dark:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.aside>
      </div>
    </AnimatePresence>
  );
}
