import { Clock, ExternalLink, MessageCircle, Sparkles } from 'lucide-react';
import { usePlatformSettings } from '../hooks/usePlatformSettings';
import { buildWhatsappHref } from '../utils/meetHelper';

export function WhatsappTeacherButton({
  studentName = '',
  className = ''
}) {
  const { settings } = usePlatformSettings();
  const href = buildWhatsappHref(
    settings.teacher_whatsapp,
    studentName
      ? `السلام عليكم أستاذنا الفاضل، أنا الطالب ${studentName} وقد سجّلت حسابي في منصة التجويد وأنتظر تفعيله وإضافتي للفوج.`
      : 'السلام عليكم أستاذنا الفاضل، أرجو تفعيل حسابي في منصة التجويد.'
  );

  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold shadow-sm transition ${className}`}
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      <span>التواصل المباشر مع الأستاذ عبر واتساب</span>
      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
    </a>
  );
}

export default function PendingActivationCard({ studentName = '' }) {
  const { settings } = usePlatformSettings();

  return (
    <section className="rounded-3xl border-2 border-gold-400/70 bg-gradient-to-l from-amber-50 via-cream-50 to-white p-5 sm:p-6 shadow-sm space-y-3 print:hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-emerald-950 text-gold-400 border border-gold-400/60 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gold-400/30 text-emerald-950 text-[11px] font-extrabold">
                <Sparkles className="w-3 h-3 text-gold-600" />
                <span>أهلاً بك يا طالب القرآن</span>
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
                حسابك بانتظار التفعيل وإلحاقك بالفوج التعليمي
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
              {settings.welcome_pending_text}
            </p>
          </div>
        </div>

        <WhatsappTeacherButton studentName={studentName} className="shrink-0" />
      </div>
    </section>
  );
}
