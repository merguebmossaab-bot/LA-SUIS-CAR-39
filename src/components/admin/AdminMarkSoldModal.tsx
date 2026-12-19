import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { BadgeCheck, X } from 'lucide-react';
import { formatPriceDZD } from '../../data/initialVehicles';
import type { Translations } from '../../i18n/translations';
import type { Language, Vehicle } from '../../types/vehicle';

interface AdminMarkSoldModalProps {
  vehicle: Vehicle | null;
  lang: Language;
  t: Translations;
  onClose: () => void;
  onConfirm: (data: {
    vehicleId: string;
    salePrice: number;
    buyerName: string;
    buyerPhone: string;
    dateSold: string;
  }) => void;
}

export default function AdminMarkSoldModal({
  vehicle,
  lang,
  t,
  onClose,
  onConfirm,
}: AdminMarkSoldModalProps) {
  const [salePrice, setSalePrice] = useState(0);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [dateSold, setDateSold] = useState('');

  useEffect(() => {
    if (!vehicle) return;
    setSalePrice(vehicle.salePrice ?? vehicle.price);
    setBuyerName(vehicle.buyerName || '');
    setBuyerPhone(vehicle.buyerPhone || '');
    setDateSold(vehicle.dateSold || new Date().toISOString().slice(0, 10));
  }, [vehicle]);

  if (!vehicle) return null;

  const totalCost = (vehicle.purchasePrice || 0) + (vehicle.extraCosts || 0);
  const netProfit = (Number(salePrice) || 0) - totalCost;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim()) return;
    onConfirm({
      vehicleId: vehicle.id,
      salePrice: Number(salePrice) || 0,
      buyerName: buyerName.trim(),
      buyerPhone: buyerPhone.trim(),
      dateSold: dateSold || new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 dark:bg-black/80 backdrop-blur-sm"
      />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={t.admin.markSold.title}
        className="relative z-10 w-full max-w-md rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-6 shadow-luxury dark:shadow-luxury-dark space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <BadgeCheck className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <div>
              <h3 className="font-display text-base font-black text-[#0F172A] dark:text-[#F8FAFC]">
                {t.admin.markSold.title}
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {vehicle.stockCode} • {vehicle.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.admin.markSold.cancel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] text-[#475569] dark:text-[#94A3B8]"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
          {t.admin.markSold.subtitle}
        </p>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              {t.admin.markSold.salePriceLabel}
            </label>
            <input
              required
              type="number"
              min="0"
              step="10000"
              value={salePrice}
              onChange={(e) => setSalePrice(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3.5 py-2.5 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              {t.admin.markSold.buyerNameLabel}
            </label>
            <input
              required
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder={t.admin.markSold.buyerNamePlaceholder}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                {t.admin.markSold.buyerPhoneLabel}
              </label>
              <input
                type="tel"
                dir="ltr"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder={t.admin.markSold.buyerPhonePlaceholder}
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                {t.admin.markSold.saleDateLabel}
              </label>
              <input
                type="date"
                value={dateSold}
                onChange={(e) => setDateSold(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
          </div>
        </div>

        {/* Live Profit Preview */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-3 space-y-1 text-xs">
          <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
            <span>{t.admin.markSold.totalCostPreview}</span>
            <span>{formatPriceDZD(totalCost, lang)}</span>
          </div>
          <div className="flex justify-between font-extrabold text-sm">
            <span className="text-[#0F172A] dark:text-[#F8FAFC]">
              {t.admin.markSold.netProfitPreview}
            </span>
            <span
              className={
                netProfit >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              {netProfit >= 0 ? '+' : ''}
              {formatPriceDZD(netProfit, lang)}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] px-4 py-2 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
          >
            {t.admin.markSold.cancel}
          </button>
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-bold text-white"
          >
            {t.admin.markSold.confirm}
          </button>
        </div>
      </form>
    </div>
  );
}
