import { BookMarked, CheckCircle2, Sparkles } from 'lucide-react';

export default function TheoryExplanationBlock({ block }) {
  const paragraphs = Array.isArray(block.paragraphs)
    ? block.paragraphs
    : typeof block.explanation === 'string' && block.explanation.trim()
      ? block.explanation.split('\n').filter((p) => p.trim())
      : [];

  const keyPoints = Array.isArray(block.key_points) ? block.key_points : [];

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-7 shadow-sm space-y-5">
      <div className="flex items-center gap-2.5 border-b border-cream-200 pb-3">
        <div className="w-9 h-9 rounded-xl bg-emerald-950 text-gold-400 flex items-center justify-center shrink-0">
          <BookMarked className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-base sm:text-lg font-extrabold text-emerald-950">
            {block.title || 'القاعدة والشرح المنظم'}
          </h4>
          <p className="text-xs text-gray-500">شرح نظري وتأصيل علمي للقاعدة</p>
        </div>
      </div>

      {block.golden_rule && (
        <div className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white rounded-2xl p-4 sm:p-5 border-2 border-gold-400/70 shadow-sm space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-gold-300">
            <Sparkles className="w-4 h-4" />
            <span>القاعدة الذهبية</span>
          </div>
          <p className="text-sm sm:text-base font-bold leading-relaxed text-cream-50">
            {block.golden_rule}
          </p>
        </div>
      )}

      {paragraphs.length > 0 && (
        <div className="space-y-3 text-sm sm:text-base text-gray-800 leading-relaxed">
          {paragraphs.map((para, idx) => (
            <p key={idx} className="bg-cream-50/70 border border-cream-200 rounded-xl p-3.5">
              {para}
            </p>
          ))}
        </div>
      )}

      {keyPoints.length > 0 && (
        <div className="bg-cream-100/80 border border-gold-400/40 rounded-2xl p-4 space-y-2.5">
          <h5 className="text-xs sm:text-sm font-extrabold text-emerald-950">
            نقاط وتنبيهات تطبيقية مهمة:
          </h5>
          <ul className="space-y-2">
            {keyPoints.map((pt, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs sm:text-sm text-gray-800"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
