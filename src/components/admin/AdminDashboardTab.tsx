import {
  AlertTriangle,
  BadgeDollarSign,
  CarFront,
  CheckCircle2,
  Clock,
  Edit3,
  FileWarning,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  formatMillions,
  formatPriceDZD,
  getDaysInStock,
} from '../../data/initialVehicles';
import type { Translations } from '../../i18n/translations';
import type { Language, Vehicle } from '../../types/vehicle';

interface AdminDashboardTabProps {
  vehicles: Vehicle[];
  lang: Language;
  t: Translations;
  onEditVehicle: (vehicle: Vehicle) => void;
}

export default function AdminDashboardTab({
  vehicles,
  lang,
  t,
  onEditVehicle,
}: AdminDashboardTabProps) {
  const unsold = vehicles.filter((v) => v.status !== 'sold');
  const sold = vehicles.filter((v) => v.status === 'sold');

  const stockCostValue = unsold.reduce(
    (sum, v) => sum + (v.purchasePrice || 0) + (v.extraCosts || 0),
    0
  );
  const expectedMarketValue = unsold.reduce(
    (sum, v) => sum + (v.price || 0),
    0
  );
  const soldRevenue = sold.reduce(
    (sum, v) => sum + (typeof v.salePrice === 'number' ? v.salePrice : v.price),
    0
  );
  const realizedProfit = sold.reduce((sum, v) => {
    const finalSale = typeof v.salePrice === 'number' ? v.salePrice : v.price;
    const cost = (v.purchasePrice || 0) + (v.extraCosts || 0);
    return sum + (finalSale - cost);
  }, 0);

  const alertVehicles = unsold
    .map((v) => ({
      vehicle: v,
      pendingDocs: v.documentStatus === 'grey_card_pending',
      days: getDaysInStock(v.dateAdded),
    }))
    .filter((item) => item.pendingDocs || item.days > 30);

  const kpis = [
    {
      label: t.admin.dashboard.totalInStock,
      value: String(unsold.length),
      sub: t.admin.dashboard.unitsLabel,
      icon: CarFront,
      accent: 'text-[#B89328] dark:text-[#D4AF37]',
    },
    {
      label: t.admin.dashboard.stockCostValue,
      value: formatPriceDZD(stockCostValue, lang),
      sub: formatMillions(stockCostValue, lang),
      icon: Wallet,
      accent: 'text-slate-700 dark:text-zinc-200',
    },
    {
      label: t.admin.dashboard.expectedMarketValue,
      value: formatPriceDZD(expectedMarketValue, lang),
      sub: formatMillions(expectedMarketValue, lang),
      icon: BadgeDollarSign,
      accent: 'text-[#B89328] dark:text-[#D4AF37]',
    },
    {
      label: t.admin.dashboard.soldVehicles,
      value: String(sold.length),
      sub: `${t.admin.dashboard.soldRevenueLabel} ${formatPriceDZD(soldRevenue, lang)}`,
      icon: CheckCircle2,
      accent: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: t.admin.dashboard.realizedProfit,
      value: formatPriceDZD(realizedProfit, lang),
      sub: formatMillions(realizedProfit, lang),
      icon: TrendingUp,
      accent:
        realizedProfit >= 0
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  {kpi.label}
                </span>
                <Icon className={`h-4 w-4 shrink-0 ${kpi.accent}`} strokeWidth={1.6} />
              </div>
              <div>
                <div className={`font-display text-lg font-black ${kpi.accent}`}>
                  {kpi.value}
                </div>
                <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {kpi.sub}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Alerts Panel */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-5">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle
            className="h-4 w-4 text-amber-500"
            strokeWidth={1.8}
          />
          <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
            {t.admin.dashboard.alertsTitle} ({alertVehicles.length})
          </h3>
        </div>

        {alertVehicles.length === 0 ? (
          <div className="flex items-center gap-2 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.6} />
            <span>{t.admin.dashboard.noAlerts}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alertVehicles.map(({ vehicle, pendingDocs, days }) => (
              <div
                key={vehicle.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {vehicle.stockCode}
                    </span>
                    <h4 className="truncate font-display text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                      {vehicle.name}
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {pendingDocs && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/35 px-2 py-0.5 font-bold text-amber-700 dark:text-amber-300">
                        <FileWarning className="h-3 w-3" strokeWidth={1.6} />
                        <span>{t.admin.dashboard.pendingDocsAlert}</span>
                      </span>
                    )}
                    {days > 30 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/35 px-2 py-0.5 font-bold text-rose-700 dark:text-rose-300">
                        <Clock className="h-3 w-3" strokeWidth={1.6} />
                        <span>{t.admin.dashboard.agedStockAlert(days)}</span>
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onEditVehicle(vehicle)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3 py-1.5 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#B89328]"
                >
                  <Edit3 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{t.admin.dashboard.quickEdit}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
