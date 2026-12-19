import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  Lock,
  Menu,
  Moon,
  PhoneCall,
  Sun,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import type { Translations } from '../i18n/translations';
import type { ContactPhone, Language, ThemeMode } from '../types/vehicle';
import {
  splitPhoneDisplayParts,
  triggerDynamicCall,
} from '../utils/antiBot';

interface NavbarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  t: Translations;
  primaryPhone?: ContactPhone;
  favoritesCount: number;
  onOpenFavorites: () => void;
  onOpenAdvisor: () => void;
  onOpenAdmin: () => void;
}

export default function Navbar({
  lang,
  onChangeLang,
  theme,
  onToggleTheme,
  t,
  primaryPhone,
  favoritesCount,
  onOpenFavorites,
  onOpenAdvisor,
  onOpenAdmin,
}: NavbarProps) {
  const displayParts = splitPhoneDisplayParts(primaryPhone?.display);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-40 px-3 sm:px-6 pt-3 pointer-events-none">
      <nav
        className={`pointer-events-auto mx-auto max-w-7xl rounded-2xl transition-all duration-300 ${
          scrolled
            ? 'bg-white/90 dark:bg-[#121216]/90 backdrop-blur-xl border border-[#E2E8F0] dark:border-white/[0.08] shadow-luxury dark:shadow-luxury-dark py-2.5 px-3 sm:px-6'
            : 'bg-white/80 dark:bg-[#121216]/75 backdrop-blur-lg border border-[#E2E8F0]/90 dark:border-white/[0.08] shadow-card py-2.5 sm:py-3 px-3 sm:px-6'
        }`}
      >
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <a href="#hero" className="min-w-0 shrink focus:outline-none">
            <BrandLogo lang={lang} />
          </a>

          {/* Desktop Navigation Links */}
          <ul className="hidden lg:flex items-center gap-7 text-sm font-semibold text-[#475569] dark:text-[#94A3B8]">
            <li>
              <a
                href="#hero"
                className="py-1.5 transition-colors hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
              >
                {t.nav.home}
              </a>
            </li>
            <li>
              <a
                href="#catalog"
                className="py-1.5 transition-colors hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
              >
                {t.nav.catalog}
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenAdvisor}
                className="py-1.5 transition-colors hover:text-[#B89328] dark:hover:text-[#D4AF37]"
              >
                {t.nav.advisor}
              </button>
            </li>
            <li>
              <a
                href="#location"
                className="py-1.5 transition-colors hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
              >
                {t.nav.location}
              </a>
            </li>
          </ul>

          {/* Desktop Right/End Actions */}
          <div className="hidden md:flex items-center gap-2">
            {/* AR | FR Language Switcher */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeLang('ar')}
                aria-pressed={lang === 'ar'}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all active:scale-[0.98] ${
                  lang === 'ar'
                    ? 'gold-gradient-bg text-white dark:text-[#09090B] shadow-sm'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                AR
              </button>
              <span className="text-slate-300 dark:text-zinc-700 text-[10px] px-0.5 select-none">
                |
              </span>
              <button
                type="button"
                onClick={() => onChangeLang('fr')}
                aria-pressed={lang === 'fr'}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all active:scale-[0.98] ${
                  lang === 'fr'
                    ? 'gold-gradient-bg text-white dark:text-[#09090B] shadow-sm'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                FR
              </button>
            </div>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              title={
                theme === 'light'
                  ? t.nav.toggleThemeDark
                  : t.nav.toggleThemeLight
              }
              aria-label={
                theme === 'light'
                  ? t.nav.toggleThemeDark
                  : t.nav.toggleThemeLight
              }
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#0F172A] dark:text-[#F8FAFC] transition-colors hover:border-[#B89328] dark:hover:border-[#D4AF37] active:scale-[0.98]"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Sun className="h-4 w-4 text-[#D4AF37]" strokeWidth={1.6} />
              )}
            </button>

            {/* Favorites Heart Button */}
            <button
              type="button"
              onClick={onOpenFavorites}
              title={t.nav.favoritesAria}
              aria-label={t.nav.favoritesAria}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#0F172A] dark:text-[#F8FAFC] transition-colors hover:border-[#B89328] dark:hover:border-[#D4AF37] active:scale-[0.98]"
            >
              <Heart
                className={`h-4 w-4 ${
                  favoritesCount > 0 ? 'fill-rose-500 text-rose-500' : ''
                }`}
                strokeWidth={1.6}
              />
              {favoritesCount > 0 && (
                <span className="absolute -top-1.5 -end-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {favoritesCount}
                </span>
              )}
            </button>

            {/* Subtle Admin Lock Icon */}
            <button
              type="button"
              onClick={onOpenAdmin}
              title={t.nav.adminAria}
              aria-label={t.nav.adminAria}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#475569] dark:text-[#94A3B8] transition-colors hover:border-[#B89328] hover:text-[#B89328] dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37] active:scale-[0.98]"
            >
              <Lock className="h-4 w-4" strokeWidth={1.6} />
            </button>

            {/* Direct Call Button (Anti-scraping dynamic call) */}
            <button
              type="button"
              onClick={() => triggerDynamicCall(primaryPhone?.display)}
              className="inline-flex items-center gap-2 rounded-xl gold-gradient-bg px-4 py-2 text-xs sm:text-sm font-bold text-white dark:text-[#09090B] shadow-sm transition-all hover:opacity-95 active:scale-[0.98] whitespace-nowrap"
            >
              <PhoneCall className="h-4 w-4" strokeWidth={1.6} />
              <span>{t.nav.callNow}</span>
            </button>
          </div>

          {/* Mobile Compact Controls */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeLang(lang === 'ar' ? 'fr' : 'ar')}
              className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-2 py-1.5 text-[11px] font-bold text-[#B89328] dark:text-[#D4AF37]"
              aria-label="Toggle language"
            >
              {lang === 'ar' ? 'FR' : 'AR'}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'light'
                  ? t.nav.toggleThemeDark
                  : t.nav.toggleThemeLight
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Sun className="h-4 w-4 text-[#D4AF37]" strokeWidth={1.6} />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenFavorites}
              aria-label={t.nav.favoritesAria}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <Heart
                className={`h-4 w-4 ${
                  favoritesCount > 0 ? 'fill-rose-500 text-rose-500' : ''
                }`}
                strokeWidth={1.6}
              />
              {favoritesCount > 0 && (
                <span className="absolute -top-1 -end-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {favoritesCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden lg:hidden"
            >
              <div className="mt-3 border-t border-[#E2E8F0] dark:border-white/[0.08] pt-3 pb-1 space-y-1.5">
                <a
                  href="#hero"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  {t.nav.home}
                </a>
                <a
                  href="#catalog"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  {t.nav.catalog}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAdvisor();
                  }}
                  className="w-full text-start rounded-xl px-3 py-2 text-sm font-semibold text-[#B89328] dark:text-[#D4AF37] hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  {t.nav.advisor}
                </button>
                <a
                  href="#location"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  {t.nav.location}
                </a>

                <div className="pt-2 flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAdmin();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-4 py-2.5 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
                  >
                    <Lock className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37]" strokeWidth={1.6} />
                    <span>{t.nav.adminAria}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerDynamicCall(primaryPhone?.display)}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl gold-gradient-bg px-4 py-2.5 text-xs font-bold text-white dark:text-[#09090B]"
                  >
                    <PhoneCall className="h-4 w-4" strokeWidth={1.6} />
                    <span>{t.nav.callNow} • </span>
                    <span dir="ltr" className="inline-flex items-center gap-1">
                      {displayParts.map((part, i) => (
                        <span key={i}>{part}</span>
                      ))}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
