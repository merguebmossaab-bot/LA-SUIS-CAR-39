import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  PhoneCall,
  Send,
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/initialVehicles';
import HumanVerify from './HumanVerify';
import WilayaSelector, { getWilayaNameByCode } from './WilayaSelector';
import { submitServerContactRequest } from '../services/api';
import type { Translations } from '../i18n/translations';
import type { ContactPhone, Language } from '../types/vehicle';
import {
  consumeRateLimitSlot,
  isHoneypotTriggered,
  isHumanFillTimeValid,
  splitPhoneDisplayParts,
  triggerDynamicCall,
  triggerDynamicWhatsApp,
} from '../utils/antiBot';

interface ContactSectionProps {
  lang: Language;
  t: Translations;
  contactPhones: ContactPhone[];
}

export default function ContactSection({
  lang,
  t,
  contactPhones,
}: ContactSectionProps) {
  const [model, setModel] = useState('');
  const [budget, setBudget] = useState('');
  const [wilayaCode, setWilayaCode] = useState('');
  const [notes, setNotes] = useState('');

  // Anti-bot state
  const mountTimestampRef = useRef<number>(Date.now());
  const [honeypot, setHoneypot] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [verifyResetKey, setVerifyResetKey] = useState(0);
  const [formNotice, setFormNotice] = useState('');
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);

  const primaryWhatsapp = contactPhones[0]?.whatsapp;

  useEffect(() => {
    if (rateLimitSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRateLimitSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitSeconds]);

  const handleRequestSubmit = (e: FormEvent) => {
    e.preventDefault();

    // Silent rejection if hidden honeypot field was populated by a bot
    if (isHoneypotTriggered(honeypot)) {
      return;
    }

    if (!model.trim()) return;

    if (!isHumanFillTimeValid(mountTimestampRef.current)) {
      setFormNotice(t.antiBot.fillTooFast);
      return;
    }

    if (!humanVerified) {
      setFormNotice(t.antiBot.verifyRequired);
      return;
    }

    const rate = consumeRateLimitSlot();
    if (!rate.allowed) {
      setRateLimitSeconds(rate.retryAfterSeconds);
      setFormNotice('');
      return;
    }

    const wilayaName = wilayaCode ? getWilayaNameByCode(wilayaCode, lang) : '';
    void submitServerContactRequest({
      desiredModel: model.trim(),
      budget: budget.trim() || undefined,
      wilayaCode: wilayaCode || undefined,
      clientNote: notes.trim() || undefined,
      _hp: honeypot,
    }).catch(() => {
      // Non-blocking fallback so customer WhatsApp still sends if offline
    });

    const msg = t.contact.requestWhatsappTemplate(
      model.trim(),
      budget.trim(),
      wilayaName || '',
      notes.trim()
    );

    setFormNotice('');
    triggerDynamicWhatsApp(msg, primaryWhatsapp);

    setHumanVerified(false);
    setVerifyResetKey((prev) => prev + 1);
    mountTimestampRef.current = Date.now();
  };

  return (
    <section
      id="location"
      className="py-16 sm:py-24 bg-[#F8F9FA] dark:bg-[#09090B]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <span className="text-xs sm:text-sm font-bold text-[#B89328] dark:text-[#D4AF37] uppercase tracking-wide">
            {t.contact.eyebrow}
          </span>
          <h2 className="mt-2 font-display text-2xl sm:text-4xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
            {t.contact.title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-[#475569] dark:text-[#94A3B8]">
            {t.contact.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* El Oued Location Card */}
          <div className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-6 sm:p-8 shadow-card flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
                  {t.brand.fullName}
                </h3>
                <p className="text-xs font-semibold text-[#B89328] dark:text-[#D4AF37] mt-0.5">
                  {t.brand.category}
                </p>
              </div>

              <div className="space-y-3.5 text-sm">
                <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-3.5">
                  <MapPin
                    className="h-5 w-5 text-[#B89328] dark:text-[#D4AF37] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                  />
                  <div>
                    <span className="block text-xs text-[#475569] dark:text-[#94A3B8]">
                      {t.contact.addressLabel}
                    </span>
                    <strong className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {t.brand.address}
                    </strong>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-3.5">
                  <PhoneCall
                    className="h-5 w-5 text-[#B89328] dark:text-[#D4AF37] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                  />
                  <div className="flex-1 min-w-0">
                    <span className="block text-xs text-[#475569] dark:text-[#94A3B8] mb-2">
                      {t.contact.phoneLabel}
                    </span>
                    <div className="space-y-2">
                      {contactPhones.map((phone) => (
                        <div
                          key={phone.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <span className="block text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                              {lang === 'ar' ? phone.labelAr : phone.labelFr}
                            </span>
                            <button
                              type="button"
                              onClick={() => triggerDynamicCall(phone.display)}
                              dir="ltr"
                              className="inline-flex items-center gap-1 font-display text-base font-black text-[#B89328] dark:text-[#D4AF37] hover:underline"
                            >
                              {splitPhoneDisplayParts(phone.display).map(
                                (part, idx) => (
                                  <span key={`${phone.id}-${idx}`}>{part}</span>
                                )
                              )}
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => triggerDynamicCall(phone.display)}
                              aria-label={t.contact.callBtn}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#B89328] hover:text-[#B89328] transition-colors"
                            >
                              <PhoneCall
                                className="h-3.5 w-3.5"
                                strokeWidth={1.6}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                triggerDynamicWhatsApp(
                                  t.floatingWhatsapp.defaultMessage,
                                  phone.whatsapp
                                )
                              }
                              aria-label={t.contact.whatsappBtn}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors"
                            >
                              <MessageCircle
                                className="h-3.5 w-3.5"
                                strokeWidth={1.6}
                              />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-3.5">
                  <Clock
                    className="h-5 w-5 text-[#B89328] dark:text-[#D4AF37] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                  />
                  <div>
                    <span className="block text-xs text-[#475569] dark:text-[#94A3B8]">
                      {t.contact.hoursLabel}
                    </span>
                    <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {t.contact.hoursValue}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={BUSINESS_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl gold-gradient-bg px-4 py-3 text-sm font-bold text-white dark:text-[#09090B] transition-all hover:opacity-95 active:scale-[0.98]"
              >
                <Navigation className="h-4 w-4" strokeWidth={1.6} />
                <span>{t.contact.openMaps}</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  triggerDynamicWhatsApp(
                    t.floatingWhatsapp.defaultMessage,
                    primaryWhatsapp
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 active:scale-[0.98]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                <span>{t.contact.whatsappBtn}</span>
              </button>
            </div>
          </div>

          {/* Request a Specific Vehicle or Truck Form */}
          <form
            onSubmit={handleRequestSubmit}
            className="lg:col-span-6 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] p-6 sm:p-8 shadow-card flex flex-col justify-between gap-5"
          >
            {/* Hidden Bot Honeypot Field */}
            <input
              type="text"
              name="website_company_ref"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="pointer-events-none fixed -left-[9999px] top-0 h-0 w-0 opacity-0"
            />

            <div className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
                  {t.contact.requestFormTitle}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
                  {t.contact.requestFormSubtitle}
                </p>
              </div>

              <div>
                <label
                  htmlFor="request-model"
                  className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5"
                >
                  {t.contact.requestModelLabel}
                </label>
                <input
                  id="request-model"
                  required
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={t.contact.requestModelPlaceholder}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="request-budget"
                  className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5"
                >
                  {t.contact.requestBudgetLabel}
                </label>
                <input
                  id="request-budget"
                  type="text"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder={t.contact.requestBudgetPlaceholder}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <WilayaSelector
                lang={lang}
                label={t.contact.requestWilayaLabel}
                searchPlaceholder={t.detailsModal.wilayaSearchPlaceholder}
                noneLabel={t.detailsModal.wilayaNone}
                selectedCode={wilayaCode}
                onSelect={setWilayaCode}
              />

              <div>
                <label
                  htmlFor="request-notes"
                  className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5"
                >
                  {t.contact.requestNotesLabel}
                </label>
                <textarea
                  id="request-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.contact.requestNotesPlaceholder}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {/* Slide-to-Verify Human Check */}
              <HumanVerify
                lang={lang}
                t={t}
                verified={humanVerified}
                onVerifyChange={(v) => {
                  setHumanVerified(v);
                  if (v) setFormNotice('');
                }}
                resetKey={verifyResetKey}
              />

              {(rateLimitSeconds > 0 || formNotice) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/15 px-3.5 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-200"
                >
                  <AlertTriangle
                    className="h-4 w-4 shrink-0 mt-0.5"
                    strokeWidth={1.7}
                  />
                  <span>
                    {rateLimitSeconds > 0
                      ? t.antiBot.rateLimited(rateLimitSeconds)
                      : formNotice}
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!humanVerified || rateLimitSeconds > 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-3.5 text-sm font-bold text-white transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4" strokeWidth={1.6} />
              <span>{t.contact.requestSubmit}</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
