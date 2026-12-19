import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Save,
  Upload,
  Video,
} from 'lucide-react';
import {
  formatPriceDZD,
  generateNextStockCode,
} from '../../data/initialVehicles';
import { uploadAdminVehicleImage } from '../../services/api';
import {
  isValidOptionalUrl,
  sanitizeExternalUrl,
  sanitizeImageUrl,
} from '../../utils/security';
import type { Translations } from '../../i18n/translations';
import type {
  DocumentStatus,
  FuelType,
  Language,
  TransmissionType,
  Vehicle,
  VehicleOrigin,
  VehicleStatus,
  VehicleType,
} from '../../types/vehicle';

interface AdminVehicleFormProps {
  existingVehicles: Vehicle[];
  initialVehicle: Vehicle | null;
  lang: Language;
  t: Translations;
  onCancel: () => void;
  onSubmit: (vehicle: Vehicle, isEdit: boolean) => void;
}

const DEFAULT_SAMPLE_IMAGE =
  'https://images.unsplash.com/photo-1605475300127-0a31e8273bc2?auto=format&fit=crop&w=1200&q=85';

export default function AdminVehicleForm({
  existingVehicles,
  initialVehicle,
  lang,
  t,
  onCancel,
  onSubmit,
}: AdminVehicleFormProps) {
  const isEdit = Boolean(initialVehicle);
  const todayIso = new Date().toISOString().slice(0, 10);

  const [openGeneral, setOpenGeneral] = useState(true);
  const [openFinancials, setOpenFinancials] = useState(true);
  const [openDocs, setOpenDocs] = useState(true);
  const [imageError, setImageError] = useState('');
  const [videoError, setVideoError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [form, setForm] = useState<Omit<Vehicle, 'id'>>(() => {
    if (initialVehicle) {
      const { id: _id, ...rest } = initialVehicle;
      return rest;
    }
    return {
      stockCode: generateNextStockCode(existingVehicles),
      vin: '',
      name: '',
      year: 2024,
      price: 2500000,
      purchasePrice: 2150000,
      extraCosts: 45000,
      vehicleType: 'car',
      origin: 'european',
      transmission: 'automatic',
      fuel: 'diesel',
      mileage: 0,
      engine: '1.6L',
      color: 'أبيض / Blanc',
      status: 'available',
      documentStatus: 'carte_grise_ready',
      supplierName: '',
      dateAdded: todayIso,
      image: DEFAULT_SAMPLE_IMAGE,
      videoUrl: '',
      notesAr: '',
      notesFr: '',
      internalNotes: '',
    };
  });

  const totalCost = (Number(form.purchasePrice) || 0) + (Number(form.extraCosts) || 0);
  const expectedProfit = (Number(form.price) || 0) - totalCost;
  const marginPct =
    totalCost > 0 ? Math.round((expectedProfit / totalCost) * 100) : 0;

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedMime = new Set(['image/png', 'image/jpeg', 'image/webp']);
    if (!allowedMime.has(file.type.toLowerCase()) || file.size > 3 * 1024 * 1024) {
      setImageError(t.admin.form.invalidImageUrlError);
      e.target.value = '';
      return;
    }

    setUploadingImage(true);
    try {
      const uploaded = await uploadAdminVehicleImage(file);
      setImageError('');
      setForm((prev) => ({ ...prev, image: uploaded.url }));
    } catch {
      setImageError(t.admin.form.invalidImageUrlError);
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const rawImage = form.image.trim();
    const safeImage = rawImage
      ? sanitizeImageUrl(rawImage)
      : DEFAULT_SAMPLE_IMAGE;
    if (rawImage && !safeImage) {
      setOpenGeneral(true);
      setImageError(t.admin.form.invalidImageUrlError);
      return;
    }

    const rawVideo = form.videoUrl?.trim() || '';
    if (rawVideo && !isValidOptionalUrl(rawVideo, 'external')) {
      setOpenGeneral(true);
      setVideoError(t.admin.form.invalidVideoUrlError);
      return;
    }
    const cleanVideo = rawVideo ? sanitizeExternalUrl(rawVideo) : '';

    setImageError('');
    setVideoError('');

    const payload: Vehicle = {
      ...form,
      id: initialVehicle ? initialVehicle.id : `vehicle-${Date.now()}`,
      stockCode:
        form.stockCode.trim() || generateNextStockCode(existingVehicles),
      vin: form.vin.trim(),
      name: form.name.trim(),
      year: Number(form.year) || 2024,
      price: Number(form.price) || 0,
      purchasePrice: Number(form.purchasePrice) || 0,
      extraCosts: Number(form.extraCosts) || 0,
      mileage: Number(form.mileage) || 0,
      engine: form.engine.trim() || '1.6L',
      color: form.color.trim() || 'أبيض / Blanc',
      supplierName: form.supplierName.trim(),
      dateAdded: form.dateAdded || todayIso,
      image: safeImage || DEFAULT_SAMPLE_IMAGE,
      videoUrl: cleanVideo ? cleanVideo : undefined,
      notesAr: form.notesAr.trim(),
      notesFr: form.notesFr.trim() || form.notesAr.trim(),
      internalNotes: form.internalNotes.trim(),
    };
    onSubmit(payload, isEdit);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Section 1: General Info & Public Specs */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenGeneral((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-3 text-start font-display text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] border-b border-[#E2E8F0]/80 dark:border-white/[0.06]"
        >
          <span>{t.admin.form.sectionGeneral}</span>
          {openGeneral ? (
            <ChevronUp className="h-4 w-4" strokeWidth={1.6} />
          ) : (
            <ChevronDown className="h-4 w-4" strokeWidth={1.6} />
          )}
        </button>

        {openGeneral && (
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.name}
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.year}
                </label>
                <input
                  required
                  type="number"
                  min="1995"
                  max="2027"
                  value={form.year}
                  onChange={(e) =>
                    setForm({ ...form, year: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.status}
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as VehicleStatus,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {(
                    [
                      'available',
                      'new',
                      'reserved',
                      'maintenance',
                      'sold',
                    ] as VehicleStatus[]
                  ).map((st) => (
                    <option key={st} value={st}>
                      {t.card.statuses[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.vehicleType}
                </label>
                <select
                  value={form.vehicleType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      vehicleType: e.target.value as VehicleType,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {(['car', 'utility', 'truck', 'suv'] as VehicleType[]).map(
                    (vt) => (
                      <option key={vt} value={vt}>
                        {t.filters.vehicleTypes[vt]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.origin}
                </label>
                <select
                  value={form.origin}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      origin: e.target.value as VehicleOrigin,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {(['european', 'chinese', 'asian'] as VehicleOrigin[]).map(
                    (o) => (
                      <option key={o} value={o}>
                        {t.filters.origins[o]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.transmission}
                </label>
                <select
                  value={form.transmission}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      transmission: e.target.value as TransmissionType,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <option value="automatic">
                    {t.filters.transmissions.automatic}
                  </option>
                  <option value="manual">{t.filters.transmissions.manual}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.fuel}
                </label>
                <select
                  value={form.fuel}
                  onChange={(e) =>
                    setForm({ ...form, fuel: e.target.value as FuelType })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {(['petrol', 'diesel', 'hybrid'] as FuelType[]).map((f) => (
                    <option key={f} value={f}>
                      {t.filters.fuels[f]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.mileage}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.mileage}
                  onChange={(e) =>
                    setForm({ ...form, mileage: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.engine}
                </label>
                <input
                  type="text"
                  value={form.engine}
                  onChange={(e) => setForm({ ...form, engine: e.target.value })}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.color}
                </label>
                <input
                  type="text"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="admin-video-url"
                  className="flex items-center gap-1.5 text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1"
                >
                  <Video
                    className="h-3.5 w-3.5 text-[#B89328] dark:text-[#D4AF37]"
                    strokeWidth={1.6}
                  />
                  <span>{t.admin.form.fields.videoUrl}</span>
                </label>
                <input
                  id="admin-video-url"
                  type="text"
                  dir="ltr"
                  value={form.videoUrl || ''}
                  onChange={(e) => {
                    setVideoError('');
                    setForm({ ...form, videoUrl: e.target.value });
                  }}
                  placeholder={t.admin.form.fields.videoPlaceholder}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {videoError && (
                  <p className="mt-1 text-xs font-semibold text-red-500">
                    {videoError}
                  </p>
                )}
              </div>
            </div>

            {/* Image URL + Base64 Upload */}
            <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {t.admin.form.fields.imageUrl}
                </span>
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-[#B89328]/40 bg-[#B89328]/10 px-3 py-1.5 text-xs font-bold text-[#9A7A1F] dark:text-[#F2E3AE]">
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{uploadingImage ? '...' : t.admin.form.uploadImage}</span>
                  <input
                    type="file"
                    disabled={uploadingImage}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                dir="ltr"
                value={form.image}
                onChange={(e) => {
                  setImageError('');
                  setForm({ ...form, image: e.target.value });
                }}
                placeholder={t.admin.form.uploadHint}
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
              />
              {imageError && (
                <p className="text-xs font-semibold text-red-500">
                  {imageError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.notesAr}
                </label>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={form.notesAr}
                  onChange={(e) =>
                    setForm({ ...form, notesAr: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                  {t.admin.form.fields.notesFr}
                </label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={form.notesFr}
                  onChange={(e) =>
                    setForm({ ...form, notesFr: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Financials & Stock (Private) */}
      <div className="rounded-2xl border border-[#B89328]/35 dark:border-[#D4AF37]/30 bg-[#F8F9FA] dark:bg-[#09090B] overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenFinancials((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-3 text-start font-display text-sm font-extrabold text-[#9A7A1F] dark:text-[#F2E3AE] border-b border-[#B89328]/20"
        >
          <span>{t.admin.form.sectionFinancials}</span>
          {openFinancials ? (
            <ChevronUp className="h-4 w-4" strokeWidth={1.6} />
          ) : (
            <ChevronDown className="h-4 w-4" strokeWidth={1.6} />
          )}
        </button>

        {openFinancials && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  {t.admin.form.fields.stockCode}
                </label>
                {!isEdit && (
                  <span className="text-[10px] font-bold text-[#B89328] dark:text-[#D4AF37]">
                    {t.admin.form.autoSkuBadge}
                  </span>
                )}
              </div>
              <input
                required
                type="text"
                dir="ltr"
                value={form.stockCode}
                onChange={(e) =>
                  setForm({ ...form, stockCode: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                {t.admin.form.fields.vin}
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.vin}
                onChange={(e) => setForm({ ...form, vin: e.target.value })}
                placeholder={t.admin.form.fields.vinPlaceholder}
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm font-mono text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                {t.admin.form.fields.dateAdded}
              </label>
              <input
                type="date"
                value={form.dateAdded}
                onChange={(e) =>
                  setForm({ ...form, dateAdded: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                {t.admin.form.fields.purchasePrice}
              </label>
              <input
                type="number"
                min="0"
                step="10000"
                value={form.purchasePrice}
                onChange={(e) =>
                  setForm({ ...form, purchasePrice: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                {t.admin.form.fields.extraCosts}
              </label>
              <input
                type="number"
                min="0"
                step="5000"
                value={form.extraCosts}
                onChange={(e) =>
                  setForm({ ...form, extraCosts: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                {t.admin.form.fields.price}
              </label>
              <input
                required
                type="number"
                min="100000"
                step="10000"
                value={form.price}
                onChange={(e) =>
                  setForm({ ...form, price: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#B89328] dark:border-[#D4AF37] bg-white dark:bg-[#121216] px-3 py-2 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              />
              {/* Live Profit Margin Calculator */}
              <div className="mt-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-2.5 py-1.5 text-[11px] space-y-0.5">
                <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
                  <span>{t.admin.form.totalCostLabel}</span>
                  <span>{formatPriceDZD(totalCost, lang)}</span>
                </div>
                <div className="flex justify-between font-extrabold">
                  <span>{t.admin.form.liveMarginLabel}</span>
                  <span
                    className={
                      expectedProfit >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {expectedProfit >= 0 ? '+' : ''}
                    {formatPriceDZD(expectedProfit, lang)} ({marginPct}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                {t.admin.form.fields.supplierName}
              </label>
              <input
                type="text"
                value={form.supplierName}
                onChange={(e) =>
                  setForm({ ...form, supplierName: e.target.value })
                }
                placeholder={t.admin.form.fields.supplierPlaceholder}
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Section 3: Documents & Internal Notes */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenDocs((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-3 text-start font-display text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] border-b border-[#E2E8F0]/80 dark:border-white/[0.06]"
        >
          <span>{t.admin.form.sectionDocs}</span>
          {openDocs ? (
            <ChevronUp className="h-4 w-4" strokeWidth={1.6} />
          ) : (
            <ChevronDown className="h-4 w-4" strokeWidth={1.6} />
          )}
        </button>

        {openDocs && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                {t.admin.form.fields.documentStatus}
              </label>
              <select
                value={form.documentStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    documentStatus: e.target.value as DocumentStatus,
                  })
                }
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {(
                  [
                    'carte_grise_ready',
                    'grey_card_pending',
                    'customs_cleared',
                    'new_registration',
                  ] as DocumentStatus[]
                ).map((d) => (
                  <option key={d} value={d}>
                    {t.card.documentStatuses[d]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#475569] dark:text-[#94A3B8] mb-1">
                {t.admin.form.fields.internalNotes}
              </label>
              <textarea
                rows={2}
                value={form.internalNotes}
                onChange={(e) =>
                  setForm({ ...form, internalNotes: e.target.value })
                }
                placeholder={t.admin.form.fields.internalNotesPlaceholder}
                className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#475569] dark:text-[#94A3B8]"
        >
          {t.admin.form.cancel}
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl gold-gradient-bg px-6 py-2.5 text-xs sm:text-sm font-bold text-white dark:text-[#09090B]"
        >
          <Save className="h-4 w-4" strokeWidth={1.6} />
          <span>{isEdit ? t.admin.form.saveEdit : t.admin.form.saveAdd}</span>
        </button>
      </div>
    </form>
  );
}
