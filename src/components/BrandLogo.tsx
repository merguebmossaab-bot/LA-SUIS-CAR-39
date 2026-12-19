import type { Language } from '../types/vehicle';

interface BrandLogoProps {
  lang: Language;
  compact?: boolean;
}

export default function BrandLogo({ lang, compact = false }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2 sm:gap-2.5 select-none min-w-0">
      <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-[#B89328]/35 dark:border-[#D4AF37]/40 bg-white dark:bg-[#121216] shadow-sm">
        <svg
          viewBox="0 0 40 40"
          className="h-5 w-5 sm:h-6 sm:w-6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M20 4L32.5 9.2V19.6C32.5 27.6 27.1 33.4 20 36C12.9 33.4 7.5 27.6 7.5 19.6V9.2L20 4Z"
            className="stroke-[#B89328] dark:stroke-[#D4AF37]"
            strokeWidth="1.9"
          />
          <path
            d="M20 12V26M13 19H27"
            className="stroke-[#B89328] dark:stroke-[#D4AF37]"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!compact && (
        <div className="flex flex-col leading-tight min-w-0">
          {lang === 'fr' ? (
            <>
              <span className="truncate font-display text-xs sm:text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                La Suisse <span className="text-gold-accent">Automobiles</span>
              </span>
              <span className="hidden sm:block text-[10px] font-medium tracking-[0.14em] text-[#475569] dark:text-[#94A3B8] uppercase">
                El Oued • Algérie
              </span>
            </>
          ) : (
            <>
              <span className="truncate font-display text-sm sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                <span className="hidden sm:inline">معرض </span>
                <span className="text-gold-accent">لاسويس</span> للسيارات
              </span>
              <span className="hidden sm:block text-[10px] font-medium tracking-[0.14em] text-[#475569] dark:text-[#94A3B8] uppercase">
                La Suisse Automobiles • El Oued
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
