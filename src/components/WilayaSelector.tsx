import { useMemo, useState } from 'react';
import { ChevronDown, MapPin, Search, X } from 'lucide-react';
import { ALGERIAN_WILAYAS } from '../data/wilayas';
import type { Wilaya } from '../data/wilayas';
import type { Language } from '../types/vehicle';

interface WilayaSelectorProps {
  lang: Language;
  label: string;
  searchPlaceholder: string;
  noneLabel: string;
  selectedCode: string;
  onSelect: (code: string) => void;
}

export function getWilayaNameByCode(
  code: string,
  lang: Language
): string | undefined {
  if (!code) return undefined;
  const found = ALGERIAN_WILAYAS.find((w) => w.code === code);
  if (!found) return undefined;
  return `${found.code} - ${lang === 'fr' ? found.nameFr : found.nameAr}`;
}

export default function WilayaSelector({
  lang,
  label,
  searchPlaceholder,
  noneLabel,
  selectedCode,
  onSelect,
}: WilayaSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedWilaya: Wilaya | undefined = useMemo(
    () => ALGERIAN_WILAYAS.find((w) => w.code === selectedCode),
    [selectedCode]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALGERIAN_WILAYAS;
    return ALGERIAN_WILAYAS.filter(
      (w) =>
        w.code.includes(q) ||
        w.nameAr.toLowerCase().includes(q) ||
        w.nameFr.toLowerCase().includes(q)
    );
  }, [query]);

  const displayLabel = selectedWilaya
    ? `${selectedWilaya.code} - ${
        lang === 'fr' ? selectedWilaya.nameFr : selectedWilaya.nameAr
      }`
    : noneLabel;

  return (
    <div className="relative space-y-1.5">
      <label className="block text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
        {label}
      </label>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#B89328] dark:hover:border-[#D4AF37] transition-colors"
      >
        <span className="flex items-center gap-2 truncate">
          <MapPin
            className="h-4 w-4 text-[#B89328] dark:text-[#D4AF37] shrink-0"
            strokeWidth={1.6}
          />
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#475569] dark:text-[#94A3B8] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          strokeWidth={1.6}
        />
      </button>

      {open && (
        <div className="mt-1 rounded-xl border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#121216] shadow-luxury dark:shadow-luxury-dark overflow-hidden">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] dark:border-white/[0.08] px-3 py-2">
            <Search
              className="h-3.5 w-3.5 text-[#475569] dark:text-[#94A3B8] shrink-0"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#475569]/70 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[#475569] hover:text-[#0F172A] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            )}
          </div>

          <div className="max-h-48 overflow-y-auto p-1.5 space-y-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                onSelect('');
                setOpen(false);
              }}
              className={`w-full rounded-lg px-3 py-2 text-start font-semibold transition-colors ${
                selectedCode === ''
                  ? 'bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#9A7A1F] dark:text-[#F2E3AE]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F8F9FA] dark:hover:bg-white/5'
              }`}
            >
              {noneLabel}
            </button>

            {filtered.map((w) => {
              const active = selectedCode === w.code;
              const name = lang === 'fr' ? w.nameFr : w.nameAr;
              return (
                <button
                  key={w.code}
                  type="button"
                  onClick={() => {
                    onSelect(w.code);
                    setOpen(false);
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-start font-semibold transition-colors flex items-center justify-between ${
                    active
                      ? 'bg-[#B89328]/15 dark:bg-[#D4AF37]/15 text-[#9A7A1F] dark:text-[#F2E3AE] font-bold'
                      : 'text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8F9FA] dark:hover:bg-white/5'
                  }`}
                >
                  <span>
                    {w.code} - {name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
