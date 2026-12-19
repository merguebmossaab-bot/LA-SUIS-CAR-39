import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calculator,
  Calendar,
  Cog,
  Cpu,
  ExternalLink,
  Fuel,
  Gauge,
  Globe2,
  MessageCircle,
  Palette,
  PhoneCall,
  Play,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import SmartImage from './SmartImage';
import WilayaSelector, { getWilayaNameByCode } from './WilayaSelector';
import {
  BUSINESS_INFO,
  formatMileage,
  formatMillions,
  formatPriceDZD,
} from '../data/initialVehicles';
import { detectVideoPlatform } from '../data/socialLinks';
import { submitServerQuote } from '../services/api';
import {
  consumeRateLimitSlot,
  splitPhoneDisplayParts,
  triggerDynamicCall,
  triggerDynamicWhatsApp,
} from '../utils/antiBot';
import { sanitizeExternalUrl } from '../utils/security';
import type { Translations } from '../i18n/translations';
import type { ContactPhone, Language, PublicVehicle } from '../types/vehicle';

interface VehicleDetailsModalProps {
  vehicle: PublicVehicle | null;
  primaryPhone?: ContactPhone;
  lang: Language;
  t: Translations;
  onClose: () => void;
}

export default function VehicleDetailsModal({
  vehicle,
  primaryPhone,
  lang,
  t,
  onClose,
}: VehicleDetailsModalProps) {
  const [tradeInInput, setTradeInInput] = useState<string>('');
  const [selectedWilayaCode, setSelectedWilayaCode] = useState<string>('');
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [submittingQuote, setSubmittingQuote] = useState(false);

  useEffect(() => {
    setTradeInInput('');
  }, [vehicle?.id]);

  useEffect(() => {
    if (rateLimitSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRateLimitSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitSeconds]);

  useEffect(() => {
    if (!vehicle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [vehicle, onClose]);

  if (!vehicle) return null;

  const priceText = formatPriceDZD(vehicle.price, lang);
  const millionsText = formatMillions(vehicle.price, lang);
  const notes = lang === 'fr' ? vehicle.notesFr : vehicle.notesAr;
  const videoUrl = sanitizeExternalUrl(vehicle.videoUrl);
  const videoPlatform = detectVideoPlatform(videoUrl);

  const selectedWilayaName = getWilayaNameByCode(selectedWilayaCode, lang);
  const phoneDisplay = primaryPhone?.display || BUSINESS_INFO.phoneDisplay;
  const phoneDisplayParts = splitPhoneDisplayParts(phoneDisplay);
  const whatsappTarget = primaryPhone?.whatsapp;

  const tradeInValue = Math.max(0, Number(tradeInInput) || 0);
  const difference = vehicle.price - tradeInValue;
  const absDiffText = formatPriceDZD(Math.abs(difference), lang);
  const absDiffMillions = formatMillions(Math.abs(difference), lang);

  const specs = [
    { icon: Calendar, label: t.card.specs.year, value: String(vehicle.year) },
    {
      icon: Gauge,
      label: t.card.specs.mileage,
      value: formatMileage(vehicle.mileage, lang),
    },
    {
      icon: Cog,
      label: t.card.specs.transmission,
      value: t.filters.transmissions[vehicle.transmission],
    },
    { icon: Fuel, label: t.card.specs.fuel, value: t.filters.fuels[vehicle.fuel] },
    { icon: Cpu, label: t.card.specs.engine, value: vehicle.engine },
    { icon: Palette, label: t.card.specs.color, value: vehicle.color },
    {
      icon: Tag,
      label: t.card.specs.type,
      value: t.filters.vehicleTypes[vehicle.vehicleType],
    },
    {
      icon: Globe2,
      label: t.card.specs.origin,
      value: t.filters.origins[vehicle.origin],
    },
  ];

  const inquiryMessage = t.detailsModal.whatsappInquiry(
    vehicle.name,
    vehicle.year,
    priceText,
    selectedWilayaName
  );
  const tradeInMessage = t.detailsModal.whatsappTradeIn(
    vehicle.name,
    vehicle.year,
    priceText,
    formatPriceDZD(tradeInValue, lang),
    absDiffText,
    selectedWilayaName
  );

  const handleGuardedWhatsApp = (msg: string) => {
    const rate = consumeRateLimitSlot();
    if (!rate.allowed) {
      setRateLimitSeconds(rate.retryAfterSeconds);
      return;
    }
    triggerDynamicWhatsApp(msg, whatsappTarget);
  };

  const handleServerVerifiedTradeIn = async () => {
    const rate = consumeRateLimitSlot();
    if (!rate.allowed) {
      setRateLimitSeconds(rate.retryAfterSeconds);
      return;
    }
    setSubmittingQuote(true);
    try {
      // Authoritative server-side price & balance calculation
      const serverQuote = await submitServerQuote({
        vehicleId: vehicle.id,
        tradeInValue,
        wilayaCode: selectedWilayaCode || undefined,
        clientSubmittedPrice: vehicle.price,
      });
      const authPriceText = formatPriceDZD(serverQuote.authoritativePrice, lang);
      const authDiffText = formatPriceDZD(
        Math.abs(serverQuote.remainingBalance),
        lang
      );
      const verifiedMsg = t.detailsModal.whatsappTradeIn(
        serverQuote.vehicleName,
        serverQuote.vehicleYear,
        authPriceText,
        formatPriceDZD(serverQuote.tradeInValue, lang),
        authDiffText,
        selectedWilayaName
      );
      triggerDynamicWhatsApp(verifiedMsg, whatsappTarget);
    } catch {
      triggerDynamicWhatsApp(tradeInMessage, whatsappTarget);
    } finally {
      setSubmittingQuote(false);
    }
  };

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
          aria-label={vehicle.name}
          className="relative z-10 max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] shadow-luxury dark:shadow-luxury-dark"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={t.detailsModal.close}
            className="absolute top-4 end-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] dark:border-white/15 bg-white/95 dark:bg-[#09090B]/90 text-[#0F172A] dark:text-[#F8FAFC] transition-colors hover:border-[#B89328] dark:hover:border-[#D4AF37]"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Start Column: Image, Video CTA, Notes & Trade-In */}
            <div className="lg:col-span-6 p-5 sm:p-6 space-y-4 bg-[#F8F9FA] dark:bg-[#0D0D10] border-b lg:border-b-0 lg:border-e border-[#E2E8F0] dark:border-white/[0.08]">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08]">
                <SmartImage
                  src={vehicle.image}
                  alt={vehicle.name}
                  loading="eager"
                  className="h-full w-full"
                />
              </div>

              {videoUrl && (
                <a
                  href={videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-[#B89328]/45 dark:border-[#D4AF37]/45 bg-white dark:bg-[#121216] px-4 py-3 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] shadow-sm transition-all hover:border-[#B89328] hover:bg-[#B89328]/10 dark:hover:border-[#D4AF37] dark:hover:bg-[#D4AF37]/15 active:scale-[0.98]"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl gold-gradient-bg text-white dark:text-[#09090B]">
                      <Play className="h-4 w-4 fill-current" strokeWidth={1.6} />
                    </span>
                    <span className="font-display">
                      {t.detailsModal.watchVideo}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-2.5 py-1 text-xs font-semibold text-[#B89328] dark:text-[#D4AF37]">
                    {videoPlatform && <span>{videoPlatform}</span>}
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </span>
                </a>
              )}

              <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-4">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
                  {t.detailsModal.notesTitle}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {notes}
                </p>
              </div>

              {/* Trade-In / Reprise Calculator */}
              <div className="rounded-2xl border border-[#B89328]/35 dark:border-[#D4AF37]/30 bg-white dark:bg-[#121216] p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  <Calculator
                    className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37]"
                    strokeWidth={1.6}
                  />
                  <span>{t.detailsModal.tradeInTitle}</span>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  {t.detailsModal.tradeInSubtitle}
                </p>
                <div>
                  <label
                    htmlFor="trade-in-amount"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                  >
                    {t.detailsModal.tradeInInputLabel}
                  </label>
                  <input
                    id="trade-in-amount"
                    type="number"
                    min="0"
                    step="50000"
                    value={tradeInInput}
                    onChange={(e) => setTradeInInput(e.target.value)}
                    placeholder={t.detailsModal.tradeInPlaceholder}
                    className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                {tradeInValue > 0 && (
                  <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#09090B] border border-[#E2E8F0] dark:border-white/[0.08] p-3 space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                        {difference >= 0
                          ? t.detailsModal.tradeInRemainingLabel
                          : t.detailsModal.tradeInOverLabel}
                      </span>
                      <div className="text-end">
                        <span className="font-display text-base font-black text-[#B89328] dark:text-[#D4AF37]">
                          {absDiffText}
                        </span>
                        <span className="block text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          ({absDiffMillions})
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={rateLimitSeconds > 0 || submittingQuote}
                      onClick={handleServerVerifiedTradeIn}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors disabled:opacity-50"
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                      <span>{t.detailsModal.sendTradeInWhatsapp}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* End Column: Title, Price, Delivery Badge, 69-Wilaya Selector, Specs, Direct CTAs */}
            <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col">
              <div className="pe-8">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="rounded-lg bg-[#B89328]/10 dark:bg-[#D4AF37]/15 px-2.5 py-0.5 text-xs font-bold text-[#9A7A1F] dark:text-[#F2E3AE]">
                    {t.filters.vehicleTypes[vehicle.vehicleType]}
                  </span>
                  <span className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] px-2.5 py-0.5 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    {t.card.statuses[vehicle.status]}
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
                  {vehicle.name}
                </h2>
              </div>

              {/* Price Box */}
              <div className="mt-4 rounded-2xl border border-[#B89328]/30 dark:border-[#D4AF37]/30 bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-3.5 flex items-baseline justify-between gap-3">
                <span className="font-display text-2xl sm:text-3xl font-black text-[#B89328] dark:text-[#D4AF37]">
                  {priceText}
                </span>
                <span className="rounded-lg bg-[#B89328]/15 dark:bg-[#D4AF37]/15 px-3 py-1 text-xs sm:text-sm font-bold text-[#9A7A1F] dark:text-[#F2E3AE]">
                  {millionsText}
                </span>
              </div>

              {/* 69-Wilaya Delivery Badge + Searchable Dropdown */}
              <div className="mt-4 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-3.5 space-y-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Truck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                  <span>{t.detailsModal.deliveryBadge}</span>
                </div>

                <WilayaSelector
                  lang={lang}
                  label={t.detailsModal.wilayaSelectLabel}
                  searchPlaceholder={t.detailsModal.wilayaSearchPlaceholder}
                  noneLabel={t.detailsModal.wilayaNone}
                  selectedCode={selectedWilayaCode}
                  onSelect={setSelectedWilayaCode}
                />
              </div>

              <div className="mt-4">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2.5">
                  {t.detailsModal.specsTitle}
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {specs.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-3"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          <Icon
                            className="h-3.5 w-3.5 text-[#B89328] dark:text-[#D4AF37]"
                            strokeWidth={1.6}
                          />
                          <span>{item.label}</span>
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {item.value}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {rateLimitSeconds > 0 && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-800 dark:text-amber-200"
                >
                  {t.antiBot.rateLimited(rateLimitSeconds)}
                </p>
              )}

              <div className="mt-auto pt-5 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={rateLimitSeconds > 0}
                  onClick={() => handleGuardedWhatsApp(inquiryMessage)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-3 text-sm font-bold text-white transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                  <span>{t.detailsModal.inquireWhatsapp}</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerDynamicCall(phoneDisplay)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl gold-gradient-bg px-5 py-3 text-sm font-bold text-white dark:text-[#09090B] transition-all hover:opacity-95 active:scale-[0.98]"
                >
                  <PhoneCall className="h-4 w-4" strokeWidth={1.6} />
                  <span>{t.detailsModal.callDirect}</span>
                  <span dir="ltr" className="inline-flex items-center gap-1">
                    •{' '}
                    {phoneDisplayParts.map((part, idx) => (
                      <span key={idx}>{part}</span>
                    ))}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
