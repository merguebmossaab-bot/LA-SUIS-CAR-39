import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, X } from 'lucide-react';
import SmartImage from './SmartImage';
import {
  formatMileage,
  formatMillions,
  formatPriceDZD,
} from '../data/initialVehicles';
import type { Translations } from '../i18n/translations';
import type { Language, PublicVehicle } from '../types/vehicle';
import { triggerDynamicWhatsApp } from '../utils/antiBot';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: PublicVehicle[];
  lang: Language;
  t: Translations;
}

export default function CompareModal({
  isOpen,
  onClose,
  vehicles,
  lang,
  t,
}: CompareModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || vehicles.length < 2) return null;

  const rows: Array<{
    label: string;
    render: (v: PublicVehicle) => string;
  }> = [
    {
      label: t.compare.price,
      render: (v) =>
        `${formatPriceDZD(v.price, lang)} (${formatMillions(v.price, lang)})`,
    },
    { label: t.card.specs.year, render: (v) => String(v.year) },
    {
      label: t.card.specs.mileage,
      render: (v) => formatMileage(v.mileage, lang),
    },
    {
      label: t.card.specs.type,
      render: (v) => t.filters.vehicleTypes[v.vehicleType],
    },
    {
      label: t.card.specs.origin,
      render: (v) => t.filters.origins[v.origin],
    },
    { label: t.card.specs.engine, render: (v) => v.engine },
    {
      label: t.card.specs.transmission,
      render: (v) => t.filters.transmissions[v.transmission],
    },
    { label: t.card.specs.fuel, render: (v) => t.filters.fuels[v.fuel] },
    { label: t.card.specs.color, render: (v) => v.color },
    { label: t.admin.inventory.cols.status, render: (v) => t.card.statuses[v.status] },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/70 dark:bg-black/80 backdrop-blur-md"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 12 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={t.compare.modalTitle}
          className="relative z-10 max-h-[90vh] w-full max-w-5xl overflow-hidden flex flex-col rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] shadow-luxury dark:shadow-luxury-dark"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-white/[0.08] px-5 sm:px-6 py-4">
            <h2 className="font-display text-lg sm:text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
              {t.compare.modalTitle}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.compare.close}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] text-[#475569] dark:text-[#94A3B8]"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4 sm:p-6">
            <table className="w-full min-w-[600px] border-collapse text-start">
              <thead>
                <tr>
                  <th className="w-40 p-3 text-start text-xs font-bold uppercase text-[#475569] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-white/[0.08]">
                    {t.compare.attribute}
                  </th>
                  {vehicles.map((v) => (
                    <th
                      key={v.id}
                      className="p-3 text-start border-b border-[#E2E8F0] dark:border-white/[0.08]"
                    >
                      <SmartImage
                        src={v.image}
                        alt={v.name}
                        className="aspect-[16/10] w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] mb-2"
                      />
                      <span className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                        {v.name}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-[#E2E8F0]/70 dark:border-white/[0.05] hover:bg-[#F8F9FA] dark:hover:bg-white/[0.02]"
                  >
                    <td className="p-3 text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                      {row.label}
                    </td>
                    {vehicles.map((v) => (
                      <td
                        key={v.id}
                        className="p-3 text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
                      >
                        {row.render(v)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="p-3" />
                  {vehicles.map((v) => (
                    <td key={v.id} className="p-3">
                      <button
                        type="button"
                        onClick={() =>
                          triggerDynamicWhatsApp(
                            t.detailsModal.whatsappInquiry(
                              v.name,
                              v.year,
                              formatPriceDZD(v.price, lang)
                            )
                          )
                        }
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2.5 text-xs font-bold text-white"
                      >
                        <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                        <span>{t.compare.inquire}</span>
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
