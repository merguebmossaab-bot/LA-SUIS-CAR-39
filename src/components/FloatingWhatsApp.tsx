import { MessageCircle } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { ContactPhone } from '../types/vehicle';
import { triggerDynamicWhatsApp } from '../utils/antiBot';

interface FloatingWhatsAppProps {
  t: Translations;
  primaryPhone?: ContactPhone;
}

export default function FloatingWhatsApp({
  t,
  primaryPhone,
}: FloatingWhatsAppProps) {
  return (
    <button
      type="button"
      onClick={() =>
        triggerDynamicWhatsApp(
          t.floatingWhatsapp.defaultMessage,
          primaryPhone?.whatsapp
        )
      }
      aria-label={t.floatingWhatsapp.label}
      title={t.floatingWhatsapp.label}
      className="group fixed bottom-5 end-5 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 px-3.5 text-xs font-bold text-white shadow-luxury transition-all hover:scale-105 active:scale-[0.97]"
    >
      <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={1.6} />
      <span className="max-w-0 overflow-hidden whitespace-nowrap transition-all duration-300 group-hover:max-w-[140px]">
        {t.floatingWhatsapp.label}
      </span>
    </button>
  );
}
