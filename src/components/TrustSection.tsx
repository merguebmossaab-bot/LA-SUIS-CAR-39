import { motion } from 'framer-motion';
import { Award, FileCheck2, ShieldCheck, Truck } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface TrustSectionProps {
  t: Translations;
}

const ICONS = [ShieldCheck, FileCheck2, Award, Truck];

export default function TrustSection({ t }: TrustSectionProps) {
  return (
    <section className="py-16 sm:py-24 bg-white dark:bg-[#0D0D10] border-y border-[#E2E8F0] dark:border-white/[0.08]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <span className="inline-flex items-center rounded-full border border-[#B89328]/30 dark:border-[#D4AF37]/30 bg-[#B89328]/10 dark:bg-[#D4AF37]/10 px-4 py-1 text-xs font-bold text-[#9A7A1F] dark:text-[#F2E3AE]">
            {t.trust.badge}
          </span>
          <h2 className="mt-3 font-display text-2xl sm:text-4xl font-black text-[#0F172A] dark:text-[#F8FAFC]">
            {t.trust.title}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#475569] dark:text-[#94A3B8]">
            {t.trust.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.trust.cards.map((card, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{
                  duration: 0.35,
                  delay: idx * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8F9FA] dark:bg-[#121216] p-6 transition-all hover:border-[#B89328]/50 dark:hover:border-[#D4AF37]/50"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#B89328]/10 dark:bg-[#D4AF37]/15 text-[#B89328] dark:text-[#D4AF37]">
                  <Icon className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <h3 className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  {card.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {card.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
