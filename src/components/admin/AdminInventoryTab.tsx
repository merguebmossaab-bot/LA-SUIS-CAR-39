import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Copy,
  Edit3,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import SmartImage from '../SmartImage';
import {
  formatPriceDZD,
  getDaysInStock,
} from '../../data/initialVehicles';
import type { Translations } from '../../i18n/translations';
import type {
  DocumentStatus,
  Language,
  ShowroomSettings,
  Vehicle,
  VehicleOrigin,
  VehicleStatus,
  VehicleType,
} from '../../types/vehicle';

interface AdminInventoryTabProps {
  vehicles: Vehicle[];
  showroomSettings: ShowroomSettings;
  onUpdateShowroomSettings: (settings: ShowroomSettings) => void;
  lang: Language;
  t: Translations;
  onEdit: (vehicle: Vehicle) => void;
  onInlineStatusChange: (vehicle: Vehicle, nextStatus: VehicleStatus) => void;
  onRequestMarkSold: (vehicle: Vehicle) => void;
  onDuplicate: (vehicle: Vehicle) => void;
  onPrintSheet: (vehicle: Vehicle) => void;
  onDelete: (id: string) => void;
}

const ALL_STATUSES: VehicleStatus[] = [
  'available',
  'new',
  'reserved',
  'maintenance',
  'sold',
];

const ALL_TYPES: VehicleType[] = ['car', 'utility', 'truck', 'suv'];
const ALL_ORIGINS: VehicleOrigin[] = ['european', 'chinese', 'asian'];
const ALL_DOCS: DocumentStatus[] = [
  'carte_grise_ready',
  'grey_card_pending',
  'customs_cleared',
  'new_registration',
];

export default function AdminInventoryTab({
  vehicles,
  showroomSettings,
  onUpdateShowroomSettings,
  lang,
  t,
  onEdit,
  onInlineStatusChange,
  onRequestMarkSold,
  onDuplicate,
  onPrintSheet,
  onDelete,
}: AdminInventoryTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<VehicleType | 'all'>('all');
  const [originFilter, setOriginFilter] = useState<VehicleOrigin | 'all'>('all');
  const [docFilter, setDocFilter] = useState<DocumentStatus | 'all'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      const matchesSearch =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.stockCode.toLowerCase().includes(q) ||
        v.vin.toLowerCase().includes(q) ||
        v.supplierName.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'all' || v.status === statusFilter;
      const matchesType =
        typeFilter === 'all' || v.vehicleType === typeFilter;
      const matchesOrigin =
        originFilter === 'all' || v.origin === originFilter;
      const matchesDoc =
        docFilter === 'all' || v.documentStatus === docFilter;
      return (
        matchesSearch &&
        matchesStatus &&
        matchesType &&
        matchesOrigin &&
        matchesDoc
      );
    });
  }, [vehicles, search, statusFilter, typeFilter, originFilter, docFilter]);

  return (
    <div className="space-y-4">
      {/* Search, Quick Filters & Public Visibility Controls */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
          <div className="md:col-span-2 relative">
            <Search
              className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569] dark:text-[#94A3B8]"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.admin.inventory.searchPlaceholder}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] ps-9 pe-3 py-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as VehicleStatus | 'all')
            }
            className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="all">{t.admin.inventory.allStatuses}</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {t.card.statuses[st]}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as VehicleType | 'all')
            }
            className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="all">{t.admin.inventory.allTypes}</option>
            {ALL_TYPES.map((vt) => (
              <option key={vt} value={vt}>
                {t.filters.vehicleTypes[vt]}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={originFilter}
              onChange={(e) =>
                setOriginFilter(e.target.value as VehicleOrigin | 'all')
              }
              className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-2.5 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="all">{t.admin.inventory.allOrigins}</option>
              {ALL_ORIGINS.map((o) => (
                <option key={o} value={o}>
                  {t.filters.origins[o]}
                </option>
              ))}
            </select>

            <select
              value={docFilter}
              onChange={(e) =>
                setDocFilter(e.target.value as DocumentStatus | 'all')
              }
              className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-2.5 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="all">{t.admin.inventory.allDocs}</option>
              {ALL_DOCS.map((d) => (
                <option key={d} value={d}>
                  {t.card.documentStatuses[d]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Public Visibility Switches */}
        <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showroomSettings.showSoldOnPublic}
              onChange={(e) =>
                onUpdateShowroomSettings({
                  ...showroomSettings,
                  showSoldOnPublic: e.target.checked,
                })
              }
              className="h-4 w-4 rounded border-slate-300 accent-[#B89328]"
            />
            <span>{t.admin.inventory.showSoldPublic}</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showroomSettings.showMaintenanceOnPublic}
              onChange={(e) =>
                onUpdateShowroomSettings({
                  ...showroomSettings,
                  showMaintenanceOnPublic: e.target.checked,
                })
              }
              className="h-4 w-4 rounded border-slate-300 accent-[#B89328]"
            />
            <span>{t.admin.inventory.showMaintenancePublic}</span>
          </label>
        </div>
      </div>

      {/* Responsive Horizontally Scrollable Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#09090B]">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
            {t.admin.inventory.empty}
          </p>
        ) : (
          <table className="w-full min-w-[960px] border-collapse text-start">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#121216] text-[11px] font-bold uppercase text-[#475569] dark:text-[#94A3B8]">
                <th className="p-3 text-start">{t.admin.inventory.cols.vehicle}</th>
                <th className="p-3 text-start">{t.admin.inventory.cols.sku}</th>
                <th className="p-3 text-start">{t.admin.inventory.cols.status}</th>
                <th className="p-3 text-start">{t.admin.inventory.cols.listedPrice}</th>
                <th className="p-3 text-start">{t.admin.inventory.cols.totalCost}</th>
                <th className="p-3 text-start">{t.admin.inventory.cols.profit}</th>
                <th className="p-3 text-start">{t.admin.inventory.cols.documents}</th>
                <th className="p-3 text-start">{t.admin.inventory.cols.days}</th>
                <th className="p-3 text-end">{t.admin.inventory.cols.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]/80 dark:divide-white/[0.06] text-xs">
              {filtered.map((v) => {
                const totalCost = (v.purchasePrice || 0) + (v.extraCosts || 0);
                const effectivePrice =
                  v.status === 'sold' && typeof v.salePrice === 'number'
                    ? v.salePrice
                    : v.price;
                const profit = effectivePrice - totalCost;
                const days = getDaysInStock(v.dateAdded, v.dateSold);

                return (
                  <tr
                    key={v.id}
                    className="hover:bg-[#F8F9FA]/80 dark:hover:bg-white/[0.02]"
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <SmartImage
                          src={v.image}
                          alt={v.name}
                          className="h-11 w-16 shrink-0 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08]"
                        />
                        <div>
                          <div className="font-display font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {v.name}
                          </div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            {v.year} • {t.filters.vehicleTypes[v.vehicleType]}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="p-3 font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {v.stockCode}
                    </td>

                    <td className="p-3">
                      <select
                        aria-label={`${t.admin.inventory.cols.status}: ${v.name}`}
                        value={v.status}
                        onChange={(e) => {
                          const next = e.target.value as VehicleStatus;
                          if (next === 'sold') {
                            onRequestMarkSold(v);
                          } else {
                            onInlineStatusChange(v, next);
                          }
                        }}
                        className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#121216] px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {t.card.statuses[st]}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="p-3 font-bold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                      {formatPriceDZD(effectivePrice, lang)}
                    </td>

                    <td className="p-3 text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                      {formatPriceDZD(totalCost, lang)}
                    </td>

                    <td
                      className={`p-3 font-extrabold whitespace-nowrap ${
                        profit >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {profit >= 0 ? '+' : ''}
                      {formatPriceDZD(profit, lang)}
                    </td>

                    <td className="p-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                          v.documentStatus === 'grey_card_pending'
                            ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {t.card.documentStatuses[v.documentStatus]}
                      </span>
                    </td>

                    <td className="p-3 font-semibold text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                      {days} {t.admin.inventory.daysSuffix}
                    </td>

                    <td className="p-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(v)}
                          title={t.admin.inventory.actions.edit}
                          aria-label={`${t.admin.inventory.actions.edit} ${v.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#121216] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#B89328]"
                        >
                          <Edit3 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>

                        {v.status !== 'sold' && (
                          <button
                            type="button"
                            onClick={() => onRequestMarkSold(v)}
                            title={t.admin.inventory.actions.markSold}
                            aria-label={`${t.admin.inventory.actions.markSold} ${v.name}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 px-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                          >
                            <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                            <span>{t.admin.inventory.actions.markSold}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onDuplicate(v)}
                          title={t.admin.inventory.actions.duplicate}
                          aria-label={`${t.admin.inventory.actions.duplicate} ${v.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#121216] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onPrintSheet(v)}
                          title={t.admin.inventory.actions.print}
                          aria-label={`${t.admin.inventory.actions.print} ${v.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#121216] text-[#B89328] dark:text-[#D4AF37]"
                        >
                          <Printer className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(v.id)}
                          title={t.admin.inventory.actions.delete}
                          aria-label={`${t.admin.inventory.actions.delete} ${v.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
