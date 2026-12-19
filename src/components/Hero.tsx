import { useEffect, useRef, useState } from 'react';
import type { FormEvent, MouseEvent } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowDown,
  ChevronDown,
  Search,
  Sparkles,
  Truck,
} from 'lucide-react';
import SmartImage from './SmartImage';
import { BUSINESS_INFO } from '../data/initialVehicles';
import type { Translations } from '../i18n/translations';
import type { Language } from '../types/vehicle';

interface HeroProps {
  lang: Language;
  t: Translations;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onOpenAdvisor: () => void;
}

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function Hero({
  t,
  searchQuery,
  onSearchChange,
  onOpenAdvisor,
}: HeroProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const coarse =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;
    setIsTouchDevice(coarse);
  }, []);

  // Mouse-reactive 3D tilt/parallax motion values (-0.5 to 0.5)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springConfig = { stiffness: 135, damping: 24, mass: 0.7 };
  const smoothX = useSpring(rawX, springConfig);
  const smoothY = useSpring(rawY, springConfig);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [4.5, -4.5]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-5.5, 5.5]);
  const translateX = useTransform(smoothX, [-0.5, 0.5], [14, -14]);
  const translateY = useTransform(smoothY, [-0.5, 0.5], [10, -10]);

  const glareX = useTransform(smoothX, [-0.5, 0.5], [18, 82]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], [18, 82]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.22) 0%, rgba(212, 175, 55, 0.1) 30%, transparent 62%)`;

  const enableInteractiveTilt = !prefersReducedMotion && !isTouchDevice;

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!enableInteractiveTilt || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(Math.max(-0.5, Math.min(0.5, xPct)));
    rawY.set(Math.max(-0.5, Math.min(0.5, yPct)));
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="hero"
      ref={heroRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden min-h-[92vh] flex flex-col items-center justify-center bg-[#09090B] pt-24 pb-12 sm:pt-28 sm:pb-14"
    >
      {/* Layer 1: Full-Bleed Car Photograph Background + 3D Tilt/Parallax */}
      <div
        className="pointer-events-none absolute inset-0 w-full h-full z-0 overflow-hidden"
        style={{ perspective: 1200 }}
      >
        <motion.div
          initial={{ opacity: 1 }}
          animate={
            isTouchDevice && !prefersReducedMotion
              ? { opacity: 1, y: [0, -6, 0] }
              : { opacity: 1 }
          }
          transition={
            isTouchDevice && !prefersReducedMotion
              ? {
                  y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
                }
              : { duration: 0.6, ease: LUXURY_EASE }
          }
          style={
            enableInteractiveTilt
              ? {
                  rotateX,
                  rotateY,
                  x: translateX,
                  y: translateY,
                  scale: 1.08,
                  transformStyle: 'preserve-3d',
                }
              : {
                  scale: 1.08,
                  transformStyle: 'preserve-3d',
                }
          }
          className="h-full w-full will-change-transform"
        >
          <SmartImage
            src={BUSINESS_INFO.heroImage}
            fallbackSrc={BUSINESS_INFO.heroFallback}
            alt={t.brand.fullName}
            loading="eager"
            className="h-full w-full"
            imgClassName="opacity-100 object-cover object-center contrast-[1.05]"
          />

          {enableInteractiveTilt && (
            <motion.div
              aria-hidden="true"
              style={{ background: glareBackground }}
              className="pointer-events-none absolute inset-0 opacity-85"
            />
          )}
        </motion.div>
      </div>

      {/* Layer 2: Clean Dark-Neutral Readability Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-black/55 via-black/35 to-black/65"
      />

      {/* Layer 3: Centered Foreground Content */}
      <div className="relative z-20 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center">
        {/* Top Frosted Pill Badges */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.05, ease: LUXURY_EASE }}
          className="flex flex-wrap items-center justify-center gap-2.5 mb-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 backdrop-blur-md px-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#F2E3AE]" />
            <span>{t.hero.badge}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F2E3AE]/40 bg-[#B89328]/25 backdrop-blur-md px-4 py-1.5 text-xs sm:text-sm font-bold text-[#FAF4DC] shadow-sm">
            <Truck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>{t.hero.deliveryBadge}</span>
          </div>
        </motion.div>

        {/* Bold Crisp White Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.12, ease: LUXURY_EASE }}
          className="font-display text-3xl sm:text-5xl lg:text-[3.6rem] font-black leading-[1.18] text-white drop-shadow-md"
        >
          {t.hero.headlineLead}{' '}
          <span className="block mt-1 text-[#F2E3AE]">
            {t.hero.headlineAccent}
          </span>
        </motion.h1>

        {/* Concise Stacked Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.2, ease: LUXURY_EASE }}
          className="mt-5 mx-auto max-w-2xl text-sm sm:text-lg leading-relaxed font-medium text-white/90 drop-shadow-md"
        >
          {t.hero.subheadline}
        </motion.p>

        {/* Primary CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.28, ease: LUXURY_EASE }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
        >
          <a
            href="#catalog"
            className="inline-flex items-center gap-2 rounded-xl gold-gradient-bg px-7 py-3.5 text-sm sm:text-base font-bold text-white dark:text-[#09090B] shadow-lg transition-all hover:opacity-95 active:scale-[0.98]"
          >
            <span>{t.hero.browseCta}</span>
            <ArrowDown className="h-4 w-4" strokeWidth={1.6} />
          </a>

          <button
            type="button"
            onClick={onOpenAdvisor}
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/15 backdrop-blur-md px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-md transition-all hover:bg-white/25 active:scale-[0.98]"
          >
            <Sparkles
              className="h-4 w-4 text-[#F2E3AE]"
              strokeWidth={1.6}
            />
            <span>{t.hero.advisorCta}</span>
          </button>
        </motion.div>

        {/* Quick-Search Bar */}
        <motion.form
          onSubmit={handleSearchSubmit}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.36, ease: LUXURY_EASE }}
          className="mt-8 w-full max-w-3xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.12] bg-white/95 dark:bg-[#121216]/95 backdrop-blur-xl p-2.5 shadow-luxury dark:shadow-luxury-dark"
        >
          <div className="relative flex-1">
            <Search
              className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569] dark:text-[#94A3B8] pointer-events-none"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.hero.searchPlaceholder}
              aria-label={t.hero.searchPlaceholder}
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] ps-10 pe-4 py-3 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#475569]/75 dark:placeholder:text-[#94A3B8]/75 focus:border-[#B89328] dark:focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl gold-gradient-bg px-7 py-3 text-sm font-bold text-white dark:text-[#09090B] transition-all hover:opacity-95 active:scale-[0.98]"
          >
            <Search className="h-4 w-4" strokeWidth={1.6} />
            <span>{t.hero.searchBtn}</span>
          </button>
        </motion.form>

        {/* Subtle Vertical Scroll Cue */}
        <motion.a
          href="#catalog"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.45 }}
          className="mt-7 inline-flex flex-col items-center gap-1 text-xs font-semibold text-white/85 hover:text-[#F2E3AE] transition-colors"
        >
          <span>{t.hero.scrollCue}</span>
          <motion.span
            animate={prefersReducedMotion ? undefined : { y: [0, 5, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="h-4 w-4" strokeWidth={1.8} />
          </motion.span>
        </motion.a>
      </div>
    </section>
  );
}
