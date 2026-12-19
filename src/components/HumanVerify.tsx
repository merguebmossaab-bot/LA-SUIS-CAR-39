import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { Language } from '../types/vehicle';

interface HumanVerifyProps {
  lang: Language;
  t: Translations;
  verified: boolean;
  onVerifyChange: (verified: boolean) => void;
  resetKey?: number;
}

interface MathChallenge {
  a: number;
  b: number;
  answer: number;
  options: number[];
}

function buildMathChallenge(seed: number): MathChallenge {
  const pairs: Array<[number, number]> = [
    [3, 4],
    [2, 5],
    [4, 5],
    [6, 3],
    [5, 4],
  ];
  const [a, b] = pairs[Math.abs(seed) % pairs.length];
  const answer = a + b;
  const distractor1 = Math.max(2, answer - 2);
  const distractor2 = answer + 3;
  const options =
    seed % 2 === 0
      ? [distractor1, answer, distractor2]
      : [answer, distractor2, distractor1];
  return { a, b, answer, options };
}

export default function HumanVerify({
  lang,
  t,
  verified,
  onVerifyChange,
  resetKey = 0,
}: HumanVerifyProps) {
  const isRtl = lang === 'ar';
  const trackRef = useRef<HTMLDivElement | null>(null);
  const handleWidthPx = 44;

  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(verified ? 1 : 0);
  const [showMathMode, setShowMathMode] = useState(false);
  const [mathError, setMathError] = useState(false);

  const challenge = useMemo(
    () => buildMathChallenge(resetKey + 3),
    [resetKey]
  );

  useEffect(() => {
    setProgress(verified ? 1 : 0);
    setDragging(false);
    setMathError(false);
  }, [resetKey, verified]);

  const computeProgressFromClientX = (clientX: number): number => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const usableWidth = Math.max(1, rect.width - handleWidthPx);
    const offset = isRtl
      ? rect.right - clientX - handleWidthPx / 2
      : clientX - rect.left - handleWidthPx / 2;
    return Math.max(0, Math.min(1, offset / usableWidth));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (verified) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const next = computeProgressFromClientX(e.clientX);
    setProgress(next);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || verified) return;
    const next = computeProgressFromClientX(e.clientX);
    setProgress(next);
    if (next >= 0.88) {
      setProgress(1);
      setDragging(false);
      onVerifyChange(true);
    }
  };

  const finishDrag = () => {
    if (!dragging || verified) return;
    setDragging(false);
    if (progress >= 0.85) {
      setProgress(1);
      onVerifyChange(true);
    } else {
      setProgress(0);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (verified) return;
    const advanceKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === advanceKey) {
      e.preventDefault();
      const next = Math.min(1, progress + 0.25);
      setProgress(next);
      if (next >= 0.88) {
        setProgress(1);
        onVerifyChange(true);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setProgress(1);
      onVerifyChange(true);
    }
  };

  const handleMathTap = (choice: number) => {
    if (choice === challenge.answer) {
      setMathError(false);
      setProgress(1);
      onVerifyChange(true);
    } else {
      setMathError(true);
    }
  };

  const trackWidthPx = trackRef.current?.clientWidth || 280;
  const maxTravelPx = Math.max(0, trackWidthPx - handleWidthPx - 6);
  const thumbOffsetPx = Math.round(progress * maxTravelPx);

  if (verified) {
    return (
      <div
        role="status"
        className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
      >
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.8} />
          <span>{t.antiBot.verifiedBadge}</span>
        </span>
        <ShieldCheck className="h-4 w-4 opacity-80" strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#09090B] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          <ShieldCheck
            className="h-3.5 w-3.5 text-[#B89328] dark:text-[#D4AF37]"
            strokeWidth={1.7}
          />
          <span>{t.antiBot.humanVerifyTitle}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setShowMathMode((prev) => !prev);
            setMathError(false);
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B89328] dark:text-[#D4AF37] hover:underline"
        >
          <Calculator className="h-3 w-3" strokeWidth={1.6} />
          <span>
            {showMathMode
              ? t.antiBot.switchToSlider
              : t.antiBot.switchToMath}
          </span>
        </button>
      </div>

      {showMathMode ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] px-3 py-2">
            <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              {t.antiBot.mathPrompt}
            </span>
            <span
              dir="ltr"
              className="font-display text-sm font-black text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {challenge.a} + {challenge.b} = ?
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {challenge.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleMathTap(opt)}
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#121216] py-2 text-xs font-black text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#B89328] hover:text-[#B89328] dark:hover:border-[#D4AF37] dark:hover:text-[#D4AF37] transition-colors active:scale-[0.97]"
              >
                {opt}
              </button>
            ))}
          </div>
          {mathError && (
            <p className="text-[11px] font-semibold text-red-500">
              {t.antiBot.mathWrong}
            </p>
          )}
        </div>
      ) : (
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={t.antiBot.sliderAria}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="relative h-11 w-full select-none touch-none overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#121216] flex items-center justify-center cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-[#B89328]/50 dark:focus:ring-[#D4AF37]/50"
        >
          {/* Filled Gold Track Progress */}
          <div
            aria-hidden="true"
            style={{
              width: `${Math.max(10, Math.round(progress * 100))}%`,
              insetInlineStart: 0,
            }}
            className="pointer-events-none absolute inset-y-0 bg-gradient-to-r from-[#B89328]/20 to-[#D4AF37]/30 transition-all duration-75"
          />

          <span className="pointer-events-none relative z-10 px-12 text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
            {t.antiBot.slidePrompt}
          </span>

          {/* Draggable Gold Handle */}
          <div
            aria-hidden="true"
            style={{
              insetInlineStart: `${3 + thumbOffsetPx}px`,
              width: `${handleWidthPx}px`,
            }}
            className="pointer-events-none absolute top-[3px] bottom-[3px] z-20 flex items-center justify-center rounded-lg gold-gradient-bg text-white dark:text-[#09090B] shadow-md transition-transform duration-75"
          >
            {isRtl ? (
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            ) : (
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
