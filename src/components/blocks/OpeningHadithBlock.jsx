import { BookOpenCheck, CheckCircle2, Sparkles } from 'lucide-react';

export default function OpeningHadithBlock({
  block,
  isPresentation = false
}) {
  const takeaways = Array.isArray(block.takeaways)
    ? block.takeaways.filter((t) => String(t || '').trim())
    : [];

  return (
    <div
      className={`rounded-3xl border-2 border-gold-400/80 bg-gradient-to-l from-amber-50/80 via-cream-50 to-white shadow-sm space-y-5 ${
        isPresentation ? 'p-6 sm:p-10' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold-400/40 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 border border-gold-400/60 flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-gold-600">
              <Sparkles className="w-3 h-3" />
              <span>وقفة البداية مع القرآن (أول ٥ دقائق)</span>
            </span>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              {block.title || 'وقفة البداية / حديث نبوي شريف'}
            </h4>
          </div>
        </div>

        {block.narrator_source && (
          <span className="px-3 py-1 rounded-xl bg-emerald-800 text-gold-300 text-xs font-extrabold shadow-sm">
            {block.narrator_source}
          </span>
        )}
      </div>

      {/* نص الحديث أو الأثر */}
      <div
        className={`rounded-2xl bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-cream-50 border-2 border-gold-400/60 text-center shadow-inner ${
          isPresentation ? 'p-6 sm:p-9' : 'p-5 sm:p-6'
        }`}
      >
        <p
          className={`font-quran text-white leading-[2.25] ${
            isPresentation ? 'text-2xl sm:text-4xl' : 'text-lg sm:text-2xl'
          }`}
        >
          «{block.hadith_text || 'أدخل نص الحديث النبوي أو الأثر من محرر الدرس...'}»
        </p>
        {block.narrator_source && (
          <p className="text-xs sm:text-sm font-bold text-gold-300 mt-3">
            — {block.narrator_source}
          </p>
        )}
      </div>

      {/* الفوائد التربوية */}
      {takeaways.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-xs sm:text-sm font-extrabold text-emerald-950">
            الفائدة التربوية والعلمية:
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {takeaways.map((point, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-emerald-700/25 p-3.5 flex items-start gap-2 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <p
                  className={`text-gray-800 font-bold leading-relaxed ${
                    isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                  }`}
                >
                  {point}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
