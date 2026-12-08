import { useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';

export default function QuickQuizBlock({
  block,
  onScoreChange,
  isPresentation = false
}) {
  const options = Array.isArray(block.options) ? block.options : [];
  const [selectedIdx, setSelectedIdx] = useState(null);
  const hasAnswered = selectedIdx !== null;
  const correctIdx = Number(block.correct_index) || 0;

  function handleChoose(idx) {
    setSelectedIdx(idx);
    if (onScoreChange) {
      onScoreChange(idx === correctIdx ? 100 : 0);
    }
  }

  return (
    <div
      className={`bg-gradient-to-l from-emerald-50/70 via-white to-amber-50/50 rounded-3xl border-2 border-gold-400/70 shadow-sm space-y-4 ${
        isPresentation ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-950 text-gold-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'
              }`}
            >
              {block.title || 'اختبر فهمك السريع'}
            </h4>
            <p className="text-[11px] font-bold text-gray-500">
              سؤال ختامي سريع لتثبيت القاعدة في الحصة
            </p>
          </div>
        </div>

        {hasAnswered && (
          <button
            type="button"
            onClick={() => setSelectedIdx(null)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cream-100 hover:bg-cream-200 text-emerald-950 text-xs font-bold border border-cream-300 transition print:hidden"
          >
            <RotateCcw className="w-3 h-3" />
            <span>إعادة</span>
          </button>
        )}
      </div>

      <p
        className={`font-extrabold text-emerald-950 leading-relaxed ${
          isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
        }`}
      >
        {block.question || 'أدخل نص السؤال من محرر الدرس...'}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {options.map((opt, idx) => {
          const isChosen = selectedIdx === idx;
          const isCorrect = idx === correctIdx;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleChoose(idx)}
              className={`text-right px-4 py-3 rounded-2xl border-2 font-bold transition flex items-center justify-between gap-2 ${
                isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
              } ${
                hasAnswered && isCorrect
                  ? 'bg-emerald-100 border-emerald-700 text-emerald-950 shadow-sm'
                  : hasAnswered && isChosen && !isCorrect
                    ? 'bg-rose-50 border-rose-500 text-rose-900'
                    : 'bg-white border-cream-300 hover:border-emerald-800/50 text-emerald-950'
              }`}
            >
              <span>{opt}</span>
              {hasAnswered && isCorrect && (
                <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
              )}
              {hasAnswered && isChosen && !isCorrect && (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {hasAnswered && (
        <div
          className={`rounded-2xl border p-3.5 text-xs sm:text-sm leading-relaxed ${
            selectedIdx === correctIdx
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="font-extrabold mb-1">
            {selectedIdx === correctIdx
              ? 'أحسنت! إجابة صحيحة ✓'
              : 'توضيح الإجابة الصحيحة:'}
          </div>
          <div>{block.explanation || 'بارك الله فيك، راجع الإجابة المظللة بالأخضر.'}</div>
        </div>
      )}
    </div>
  );
}
