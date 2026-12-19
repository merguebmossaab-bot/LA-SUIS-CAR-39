import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import SmartImage from './SmartImage';
import WilayaSelector, { getWilayaNameByCode } from './WilayaSelector';
import {
  formatMillions,
  formatPriceDZD,
} from '../data/initialVehicles';
import type { Translations } from '../i18n/translations';
import type {
  AdvisorAnswers,
  AdvisorPriority,
  AdvisorUseCase,
  ContactPhone,
  Language,
  PublicVehicle,
} from '../types/vehicle';
import {
  consumeRateLimitSlot,
  triggerDynamicWhatsApp,
} from '../utils/antiBot';

interface SmartAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: PublicVehicle[];
  primaryPhone?: ContactPhone;
  lang: Language;
  t: Translations;
  onSelectVehicle: (vehicle: PublicVehicle) => void;
}

interface ScoredVehicle {
  vehicle: PublicVehicle;
  score: number;
  reasons: string[];
  matchedName: boolean;
}

function scoreVehicle(
  vehicle: PublicVehicle,
  answers: AdvisorAnswers,
  t: Translations
): ScoredVehicle {
  let score = 40;
  const reasons: string[] = [];
  const numPrice = Number(vehicle.price) || 0;
  let matchedName = false;

  // 0. Desired Car Name priority matching (strong score boost)
  const rawQuery = answers.desiredCarName.trim().toLowerCase();
  if (rawQuery) {
    const tokens = rawQuery.split(/\s+/).filter(Boolean);
    const vehicleNameLower = vehicle.name.toLowerCase();
    const typeLower =
      `${t.filters.vehicleTypes[vehicle.vehicleType]} ${vehicle.vehicleType}`.toLowerCase();
    const originLower =
      `${t.filters.origins[vehicle.origin]} ${vehicle.origin}`.toLowerCase();
    const haystack = `${vehicleNameLower} ${typeLower} ${originLower} ${vehicle.engine.toLowerCase()}`;

    const fullNameMatch = vehicleNameLower.includes(rawQuery);
    const tokenNameMatches = tokens.filter((tk) =>
      vehicleNameLower.includes(tk)
    ).length;
    const generalMatches = tokens.filter((tk) => haystack.includes(tk)).length;

    if (fullNameMatch || (tokens.length > 0 && tokenNameMatches === tokens.length)) {
      score += 46;
      matchedName = true;
      reasons.push(t.advisor.reasons.nameMatch);
    } else if (tokenNameMatches > 0) {
      score += 32;
      matchedName = true;
      reasons.push(t.advisor.reasons.nameMatch);
    } else if (generalMatches > 0) {
      score += 18;
      reasons.push(t.advisor.reasons.nameMatch);
    }
  }

  // 1. Budget compatibility (strict numeric comparison)
  if (answers.budget === 'under150') {
    if (numPrice <= 1500000) {
      score += 24;
      reasons.push(t.advisor.reasons.budgetFit);
    } else if (numPrice <= 2850000) {
      score += 6;
    } else {
      score -= 18;
    }
  } else if (answers.budget === '150to300') {
    if (numPrice > 1500000 && numPrice <= 3000000) {
      score += 24;
      reasons.push(t.advisor.reasons.budgetFit);
    } else if (numPrice <= 1500000) {
      score += 14;
      reasons.push(t.advisor.reasons.affordableChoice);
    } else {
      score -= 10;
    }
  } else if (answers.budget === '300to500') {
    if (numPrice > 3000000 && numPrice <= 5000000) {
      score += 24;
      reasons.push(t.advisor.reasons.budgetFit);
    } else if (numPrice <= 3000000) {
      score += 12;
    } else {
      score -= 8;
    }
  } else {
    score += 16;
    reasons.push(t.advisor.reasons.budgetFit);
  }

  // 2. Main use-case compatibility
  if (answers.useCase === 'city') {
    if (vehicle.vehicleType === 'car') {
      score += 20;
      reasons.push(t.advisor.reasons.useFit);
    } else if (vehicle.vehicleType === 'suv') {
      score += 10;
    }
  } else if (answers.useCase === 'family') {
    if (vehicle.vehicleType === 'suv' || vehicle.vehicleType === 'car') {
      score += 18;
      reasons.push(t.advisor.reasons.useFit);
    }
  } else if (answers.useCase === 'cargo') {
    if (vehicle.vehicleType === 'truck' || vehicle.vehicleType === 'utility') {
      score += 24;
      reasons.push(t.advisor.reasons.useFit);
    } else {
      score -= 12;
    }
  } else if (answers.useCase === 'offroad') {
    if (
      vehicle.vehicleType === 'suv' ||
      vehicle.name.toLowerCase().includes('4x4') ||
      vehicle.name.toLowerCase().includes('hilux')
    ) {
      score += 24;
      reasons.push(t.advisor.reasons.useFit);
    } else if (vehicle.vehicleType === 'truck') {
      score += 10;
    } else {
      score -= 10;
    }
  }

  // 3. Priority scoring
  if (answers.priority === 'lowestPrice') {
    if (numPrice < 3000000) {
      score += 14;
      reasons.push(t.advisor.reasons.affordableChoice);
    }
  } else if (answers.priority === 'economy') {
    if (vehicle.fuel === 'diesel' || vehicle.fuel === 'hybrid' || numPrice < 2000000) {
      score += 14;
      reasons.push(t.advisor.reasons.fuelEconomy);
    }
  } else if (answers.priority === 'comfort') {
    if (vehicle.transmission === 'automatic') {
      score += 14;
      reasons.push(t.advisor.reasons.luxuryComfort);
    }
  } else if (answers.priority === 'newestLowKm') {
    if (vehicle.year >= 2023 && vehicle.mileage <= 20000) {
      score += 15;
      reasons.push(t.advisor.reasons.lowMileage);
    }
  }

  if (vehicle.status === 'sold' || vehicle.status === 'maintenance') {
    score -= 40;
  } else if (vehicle.status === 'reserved') {
    score -= 12;
  } else if (vehicle.status === 'new') {
    score += 4;
  }

  const clamped = Math.max(52, Math.min(99, score));
  const uniqueReasons =
    reasons.length > 0
      ? Array.from(new Set(reasons)).slice(0, 2)
      : [t.advisor.reasons.affordableChoice];

  return {
    vehicle,
    score: clamped,
    reasons: uniqueReasons,
    matchedName,
  };
}

export default function SmartAdvisorModal({
  isOpen,
  onClose,
  vehicles,
  primaryPhone,
  lang,
  t,
  onSelectVehicle,
}: SmartAdvisorModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [answers, setAnswers] = useState<AdvisorAnswers>({
    desiredCarName: '',
    wilayaCode: '',
    budget: 'under150',
    useCase: 'city',
    priority: 'economy',
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (rateLimitSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRateLimitSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitSeconds]);

  const scoredResults = useMemo(() => {
    const activePool = vehicles.filter(
      (v) => v.status !== 'sold' && v.status !== 'maintenance'
    );
    const pool = activePool.length > 0 ? activePool : vehicles;
    return pool
      .map((v) => scoreVehicle(v, answers, t))
      .sort((a, b) => b.score - a.score);
  }, [vehicles, answers, t]);

  const recommendations = useMemo(
    () => scoredResults.slice(0, 3),
    [scoredResults]
  );

  const hasExactDesiredMatch = useMemo(() => {
    const q = answers.desiredCarName.trim();
    if (!q) return true;
    return scoredResults.some((item) => item.matchedName);
  }, [answers.desiredCarName, scoredResults]);

  if (!isOpen) return null;

  const budgetKeys: Array<AdvisorAnswers['budget']> = [
    'under150',
    '150to300',
    '300to500',
    'open',
  ];
  const useKeys: AdvisorUseCase[] = ['city', 'family', 'cargo', 'offroad'];
  const priorityKeys: AdvisorPriority[] = [
    'lowestPrice',
    'economy',
    'comfort',
    'newestLowKm',
  ];

  const desiredNameTrimmed = answers.desiredCarName.trim();
  const wilayaName = getWilayaNameByCode(answers.wilayaCode, lang);
  const orderExactMessage = t.advisor.orderExactWhatsapp(
    desiredNameTrimmed,
    t.advisor.budgets[answers.budget],
    wilayaName
  );

  const handleOrderExactWhatsapp = () => {
    const rate = consumeRateLimitSlot();
    if (!rate.allowed) {
      setRateLimitSeconds(rate.retryAfterSeconds);
      return;
    }
    triggerDynamicWhatsApp(orderExactMessage, primaryPhone?.whatsapp);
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
          aria-label={t.advisor.title}
          className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] shadow-luxury dark:shadow-luxury-dark"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-white/[0.08] px-5 sm:px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
                <Sparkles className="h-5 w-5" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-lg font-black text-[#0F172A] dark:text-[#F8FAFC]">
                  {t.advisor.title}
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  {t.advisor.subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.advisor.close}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          <div className="p-5 sm:p-6">
            {step <= 3 ? (
              <div className="space-y-5">
                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#B89328] dark:text-[#D4AF37]">
                    <span>{t.advisor.stepOf(step, 3)}</span>
                    <span>{Math.round((step / 3) * 100)}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-[#09090B] overflow-hidden">
                    <div
                      className="h-full rounded-full gold-gradient-bg transition-all duration-300"
                      style={{ width: `${(step / 3) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Step 1: Desired Car Name + Budget + Wilaya */}
                {step === 1 && (
                  <div className="space-y-4">
                    <h3 className="font-display text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                      {t.advisor.step1Title}
                    </h3>

                    {/* Desired Car Name Input */}
                    <div>
                      <label
                        htmlFor="advisor-desired-car"
                        className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5"
                      >
                        {t.advisor.desiredCarLabel}
                      </label>
                      <div className="relative">
                        <Search
                          className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569] dark:text-[#94A3B8] pointer-events-none"
                          strokeWidth={1.6}
                        />
                        <input
                          id="advisor-desired-car"
                          type="text"
                          value={answers.desiredCarName}
                          onChange={(e) =>
                            setAnswers((prev) => ({
                              ...prev,
                              desiredCarName: e.target.value,
                            }))
                          }
                          placeholder={t.advisor.desiredCarPlaceholder}
                          className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] ps-10 pe-4 py-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Budget Options */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {budgetKeys.map((key) => {
                        const selected = answers.budget === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, budget: key }))
                            }
                            className={`rounded-2xl border p-4 text-start transition-all active:scale-[0.98] ${
                              selected
                                ? 'border-[#B89328] dark:border-[#D4AF37] bg-[#B89328]/10 dark:bg-[#D4AF37]/15'
                                : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] hover:border-[#B89328]/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                                {t.advisor.budgets[key]}
                              </span>
                              {selected && (
                                <CheckCircle2
                                  className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37] shrink-0"
                                  strokeWidth={1.6}
                                />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Optional Delivery Wilaya */}
                    <WilayaSelector
                      lang={lang}
                      label={t.advisor.wilayaLabel}
                      searchPlaceholder={t.detailsModal.wilayaSearchPlaceholder}
                      noneLabel={t.detailsModal.wilayaNone}
                      selectedCode={answers.wilayaCode}
                      onSelect={(code) =>
                        setAnswers((prev) => ({ ...prev, wilayaCode: code }))
                      }
                    />
                  </div>
                )}

                {/* Step 2: Use Case */}
                {step === 2 && (
                  <div className="space-y-3">
                    <h3 className="font-display text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                      {t.advisor.step2Title}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {useKeys.map((key) => {
                        const selected = answers.useCase === key;
                        const item = t.advisor.uses[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, useCase: key }))
                            }
                            className={`rounded-2xl border p-4 text-start transition-all active:scale-[0.98] ${
                              selected
                                ? 'border-[#B89328] dark:border-[#D4AF37] bg-[#B89328]/10 dark:bg-[#D4AF37]/15'
                                : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] hover:border-[#B89328]/40'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                                {item.title}
                              </span>
                              {selected && (
                                <CheckCircle2
                                  className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37]"
                                  strokeWidth={1.6}
                                />
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                              {item.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Step 3: Priority */}
                {step === 3 && (
                  <div className="space-y-3">
                    <h3 className="font-display text-xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                      {t.advisor.step3Title}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {priorityKeys.map((key) => {
                        const selected = answers.priority === key;
                        const item = t.advisor.priorities[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              setAnswers((prev) => ({ ...prev, priority: key }))
                            }
                            className={`rounded-2xl border p-4 text-start transition-all active:scale-[0.98] ${
                              selected
                                ? 'border-[#B89328] dark:border-[#D4AF37] bg-[#B89328]/10 dark:bg-[#D4AF37]/15'
                                : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] hover:border-[#B89328]/40'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                                {item.title}
                              </span>
                              {selected && (
                                <CheckCircle2
                                  className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37]"
                                  strokeWidth={1.6}
                                />
                              )}
                            </div>
                            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                              {item.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Navigation Controls */}
                <div className="pt-3 flex items-center justify-between gap-3 border-t border-[#E2E8F0] dark:border-white/[0.08]">
                  <button
                    type="button"
                    disabled={step === 1}
                    onClick={() =>
                      setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3) : 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#475569] dark:text-[#94A3B8] disabled:opacity-40"
                  >
                    {lang === 'ar' ? (
                      <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                    ) : (
                      <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
                    )}
                    <span>{t.advisor.prev}</span>
                  </button>

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={() => setStep((prev) => (prev + 1) as 2 | 3)}
                      className="inline-flex items-center gap-1.5 rounded-xl gold-gradient-bg px-6 py-2.5 text-xs sm:text-sm font-bold text-white dark:text-[#09090B] active:scale-[0.98]"
                    >
                      <span>{t.advisor.next}</span>
                      {lang === 'ar' ? (
                        <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
                      ) : (
                        <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-2 rounded-xl gold-gradient-bg px-6 py-2.5 text-xs sm:text-sm font-bold text-white dark:text-[#09090B] active:scale-[0.98]"
                    >
                      <Sparkles className="h-4 w-4" strokeWidth={1.6} />
                      <span>{t.advisor.findMatches}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
                      {t.advisor.resultsTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
                      {t.advisor.resultsSubtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] px-3.5 py-2 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#B89328]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>{t.advisor.restart}</span>
                  </button>
                </div>

                {/* Custom Request Banner when typed car name isn't in stock */}
                {desiredNameTrimmed && !hasExactDesiredMatch && (
                  <div className="rounded-2xl border border-[#B89328]/40 dark:border-[#D4AF37]/40 bg-[#FAF7EE] dark:bg-[#191610] p-4 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {t.advisor.notFoundBanner(desiredNameTrimmed)}
                      </p>
                      <button
                        type="button"
                        disabled={rateLimitSeconds > 0}
                        onClick={handleOrderExactWhatsapp}
                        className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                        <span>{t.advisor.orderExactCta(desiredNameTrimmed)}</span>
                      </button>
                    </div>
                    {rateLimitSeconds > 0 && (
                      <p role="alert" className="text-xs font-bold text-amber-700 dark:text-amber-300">
                        {t.antiBot.rateLimited(rateLimitSeconds)}
                      </p>
                    )}
                  </div>
                )}

                {recommendations.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
                    {t.advisor.noMatches}
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {recommendations.map(({ vehicle, score, reasons }) => (
                      <div
                        key={vehicle.id}
                        className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-4"
                      >
                        <div className="flex items-center gap-4">
                          <SmartImage
                            src={vehicle.image}
                            alt={vehicle.name}
                            className="h-20 w-28 shrink-0 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08]"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                                {score}% {t.advisor.matchLabel}
                              </span>
                              <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
                                {vehicle.year}
                              </span>
                            </div>
                            <h4 className="mt-1 font-display text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                              {vehicle.name}
                            </h4>
                            <div className="mt-0.5 text-sm font-black text-[#B89328] dark:text-[#D4AF37]">
                              {formatPriceDZD(vehicle.price, lang)}{' '}
                              <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                                ({formatMillions(vehicle.price, lang)})
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                              • {reasons.join(' • ')}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectVehicle(vehicle);
                          }}
                          className="shrink-0 rounded-xl gold-gradient-bg px-4 py-2.5 text-xs sm:text-sm font-bold text-white dark:text-[#09090B] active:scale-[0.98]"
                        >
                          {t.advisor.viewDetails}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
