import { MapPin, MessageCircle, PhoneCall } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { BUSINESS_INFO } from '../data/initialVehicles';
import type { Translations } from '../i18n/translations';
import type { ContactPhone, Language, SocialLinks } from '../types/vehicle';
import {
  splitPhoneDisplayParts,
  triggerDynamicCall,
  triggerDynamicWhatsApp,
} from '../utils/antiBot';
import { sanitizeExternalUrl } from '../utils/security';

interface FooterProps {
  lang: Language;
  t: Translations;
  socialLinks: SocialLinks;
  contactPhones: ContactPhone[];
  onOpenAdvisor: () => void;
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3v6Z" />
    </svg>
  );
}

export default function Footer({
  lang,
  t,
  socialLinks,
  contactPhones,
  onOpenAdvisor,
}: FooterProps) {
  const primaryPhone = contactPhones[0];
  const socialItems = [
    {
      key: 'facebook',
      label: 'Facebook',
      href: sanitizeExternalUrl(socialLinks.facebook),
      icon: <FacebookIcon />,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      href: sanitizeExternalUrl(socialLinks.instagram),
      icon: <InstagramIcon />,
    },
    {
      key: 'tiktok',
      label: 'TikTok',
      href: sanitizeExternalUrl(socialLinks.tiktok),
      icon: <TikTokIcon />,
    },
    {
      key: 'youtube',
      label: 'YouTube',
      href: sanitizeExternalUrl(socialLinks.youtube),
      icon: <YouTubeIcon />,
    },
  ].filter((item) => item.href !== '');

  return (
    <footer className="border-t border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#09090B] pt-12 pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#E2E8F0] dark:border-white/[0.08]">
          <div className="md:col-span-5 space-y-4">
            <BrandLogo lang={lang} />
            <p className="max-w-sm text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              {t.footer.desc}
            </p>

            {/* Social Media Row */}
            <div className="pt-1">
              <span className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] mb-2.5">
                {t.footer.followUs}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {socialItems.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    title={item.label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#121216] text-[#475569] dark:text-[#94A3B8] transition-all hover:border-[#B89328] hover:text-[#B89328] dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37] hover:-translate-y-0.5 active:scale-[0.96]"
                  >
                    {item.icon}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    triggerDynamicWhatsApp(
                      t.floatingWhatsapp.defaultMessage,
                      primaryPhone?.whatsapp
                    )
                  }
                  aria-label="WhatsApp"
                  title="WhatsApp"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#121216] text-[#475569] dark:text-[#94A3B8] transition-all hover:border-[#B89328] hover:text-[#B89328] dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37] hover:-translate-y-0.5 active:scale-[0.96]"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t.footer.quickLinks}
            </h4>
            <ul className="space-y-2 text-sm text-[#475569] dark:text-[#94A3B8]">
              <li>
                <a
                  href="#hero"
                  className="hover:text-[#B89328] dark:hover:text-[#D4AF37]"
                >
                  {t.nav.home}
                </a>
              </li>
              <li>
                <a
                  href="#catalog"
                  className="hover:text-[#B89328] dark:hover:text-[#D4AF37]"
                >
                  {t.nav.catalog}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdvisor}
                  className="hover:text-[#B89328] dark:hover:text-[#D4AF37]"
                >
                  {t.nav.advisor}
                </button>
              </li>
              <li>
                <a
                  href="#location"
                  className="hover:text-[#B89328] dark:hover:text-[#D4AF37]"
                >
                  {t.nav.location}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t.footer.contactTitle}
            </h4>
            <ul className="space-y-2 text-sm text-[#475569] dark:text-[#94A3B8]">
              <li className="flex items-center gap-2">
                <MapPin
                  className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37] shrink-0"
                  strokeWidth={1.6}
                />
                <a
                  href={BUSINESS_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0F172A] dark:hover:text-white"
                >
                  {t.brand.address}
                </a>
              </li>
              {contactPhones.map((phone) => (
                <li key={phone.id} className="flex flex-wrap items-center gap-2">
                  <PhoneCall
                    className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37] shrink-0"
                    strokeWidth={1.6}
                  />
                  <button
                    type="button"
                    onClick={() => triggerDynamicCall(phone.display)}
                    dir="ltr"
                    className="inline-flex items-center gap-1 font-semibold hover:text-[#0F172A] dark:hover:text-white"
                  >
                    {splitPhoneDisplayParts(phone.display).map((part, idx) => (
                      <span key={`${phone.id}-f-${idx}`}>{part}</span>
                    ))}
                  </button>
                  <span className="text-[11px] text-[#475569]/80 dark:text-[#94A3B8]/80">
                    ({lang === 'ar' ? phone.labelAr : phone.labelFr})
                  </span>
                </li>
              ))}
              <li className="flex items-center gap-2">
                <MessageCircle
                  className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                  strokeWidth={1.6}
                />
                <button
                  type="button"
                  onClick={() =>
                    triggerDynamicWhatsApp(
                      t.floatingWhatsapp.defaultMessage,
                      primaryPhone?.whatsapp
                    )
                  }
                  className="hover:text-emerald-600 dark:hover:text-emerald-400"
                >
                  {t.contact.whatsappBtn}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          <p>
            © {new Date().getFullYear()} {t.brand.fullName} —{' '}
            {BUSINESS_INFO.nameFr}. {t.footer.rights}
          </p>
          <p>{t.brand.address}</p>
        </div>
      </div>
    </footer>
  );
}
