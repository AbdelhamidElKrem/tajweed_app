import { AlertTriangle, CheckCircle2, Microscope, Sparkles, XCircle } from 'lucide-react';

const VARIANT_META = {
  warsh_exception: {
    badge: 'استثناء خاص برواية ورش',
    containerCls: 'border-gold-500 bg-gradient-to-b from-amber-50/40 to-white',
    badgeCls: 'bg-gold-400 text-emerald-950',
    icon: Sparkles
  },
  morphological_reason: {
    badge: 'تعليل صرفي / لغوي',
    containerCls: 'border-emerald-700/40 bg-gradient-to-b from-emerald-50/30 to-white',
    badgeCls: 'bg-emerald-800 text-white',
    icon: Microscope
  },
  lahn_alert: {
    badge: 'تنبيه واحتراز من اللحن',
    containerCls: 'border-rose-400/70 bg-gradient-to-b from-rose-50/40 to-white',
    badgeCls: 'bg-rose-700 text-white',
    icon: AlertTriangle
  }
};

export default function ExceptionAndAlertBlock({
  block,
  isPresentation = false
}) {
  const variant = block.variant || 'warsh_exception';
  const meta = VARIANT_META[variant] || VARIANT_META.warsh_exception;
  const Icon = meta.icon;

  return (
    <div
      className={`rounded-3xl border-2 shadow-sm space-y-4 ${meta.containerCls} ${
        isPresentation ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <h4
            className={`font-extrabold text-emerald-950 ${
              isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
            }`}
          >
            {block.title || meta.badge}
          </h4>
        </div>

        <span className={`px-3 py-1 rounded-xl text-xs font-extrabold ${meta.badgeCls}`}>
          {meta.badge}
        </span>
      </div>

      {variant === 'warsh_exception' && (
        <div className="space-y-4">
          {block.mushaf_example && (
            <div className="bg-white border-2 border-gold-400/60 rounded-2xl p-4 text-center">
              <div
                className={`font-mushaf text-emerald-950 ${
                  isPresentation ? 'text-3xl sm:text-4xl leading-[2.3]' : 'text-2xl sm:text-3xl leading-[2.2]'
                }`}
              >
                {block.mushaf_example}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-cream-300 bg-white p-4 space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-lg bg-cream-200 text-emerald-950 text-xs font-extrabold">
                الأصل / القاعدة العامة
              </span>
              <p
                className={`text-gray-800 leading-relaxed ${
                  isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                }`}
              >
                {block.general_rule || '—'}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-gold-400 bg-amber-50/70 p-4 space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-lg bg-gold-400 text-emerald-950 text-xs font-extrabold">
                المستثنى عند ورش وسببه
              </span>
              <p
                className={`text-emerald-950 font-semibold leading-relaxed ${
                  isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                }`}
              >
                {block.exception_rule || '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {variant === 'morphological_reason' && (
        <div className="space-y-4">
          {block.mushaf_example && (
            <div className="bg-emerald-950 text-cream-50 border-2 border-gold-400/60 rounded-2xl p-4 text-center">
              <div
                className={`font-mushaf text-gold-300 ${
                  isPresentation ? 'text-3xl sm:text-4xl leading-[2.3]' : 'text-2xl sm:text-3xl leading-[2.2]'
                }`}
              >
                {block.mushaf_example}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-emerald-700/25 bg-white p-4 space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                أصل الكلمة والبنية الصرفية
              </span>
              <p
                className={`text-gray-800 leading-relaxed ${
                  isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                }`}
              >
                {block.general_rule || '—'}
              </p>
            </div>

            <div className="rounded-2xl border border-gold-400/60 bg-cream-50 p-4 space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-lg bg-gold-400/40 text-emerald-950 text-xs font-extrabold">
                العلة الصوتية والأثر في الأداء
              </span>
              <p
                className={`text-emerald-950 font-medium leading-relaxed ${
                  isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                }`}
              >
                {block.exception_rule || '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {variant === 'lahn_alert' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-50/70 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-emerald-800 text-xs font-extrabold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>النطق الصحيح ✓</span>
              </div>
              <p
                className={`font-mushaf text-emerald-950 leading-relaxed ${
                  isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
                }`}
              >
                {block.correct_pronunciation || '—'}
              </p>
            </div>

            <div className="rounded-2xl border-2 border-rose-500 bg-rose-50/70 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-rose-700 text-xs font-extrabold">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>النطق الخاطئ ✗ (اللحن الشائع)</span>
              </div>
              <p
                className={`font-mushaf text-rose-900 leading-relaxed ${
                  isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
                }`}
              >
                {block.wrong_pronunciation || '—'}
              </p>
            </div>
          </div>

          {block.alert_note && (
            <div className="bg-white border border-amber-300 rounded-2xl p-3.5 text-gray-700 leading-relaxed">
              <span className="font-extrabold text-amber-900">التوجيه العملي: </span>
              <span className={isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'}>
                {block.alert_note}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
