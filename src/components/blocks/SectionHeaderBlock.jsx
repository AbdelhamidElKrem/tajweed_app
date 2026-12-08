import { Bookmark, CheckCircle2, Circle } from 'lucide-react';

export default function SectionHeaderBlock({
  block,
  isPresentation = false,
  isSectionCompleted = false,
  activeHalqaName = '',
  onToggleSectionCompleted
}) {
  return (
    <div
      className={`rounded-3xl border-2 bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white shadow-md flex flex-wrap items-center justify-between gap-3 ${
        isSectionCompleted ? 'border-emerald-400' : 'border-gold-400/70'
      } ${isPresentation ? 'p-6 sm:p-8' : 'p-4 sm:p-5'}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-2xl bg-gold-400 text-emerald-950 flex items-center justify-center font-extrabold text-base shrink-0 shadow">
          {block.section_number ? block.section_number : <Bookmark className="w-5 h-5" />}
        </div>
        <div>
          <span className="inline-block text-[11px] font-extrabold text-gold-300 mb-0.5">
            بداية فقرة درس جديدة
          </span>
          <h4
            className={`font-extrabold text-white leading-snug ${
              isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
            }`}
          >
            {block.title || 'فقرة جديدة من الدرس'}
          </h4>
          {block.subtitle && (
            <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
              {block.subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {isSectionCompleted && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-700/80 border border-emerald-400 text-white text-xs font-extrabold">
            <CheckCircle2 className="w-4 h-4 text-gold-300" />
            <span>
              مشروحة {activeHalqaName ? `لـ ${activeHalqaName}` : 'للفوج'} ✓
            </span>
          </span>
        )}

        {onToggleSectionCompleted && (
          <button
            type="button"
            onClick={() => onToggleSectionCompleted(block.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition shadow-sm ${
              isSectionCompleted
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-300'
                : 'bg-gold-400 hover:bg-gold-500 text-emerald-950 border-gold-300'
            }`}
          >
            {isSectionCompleted ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>مشروحة للفوج الحالي ✓</span>
              </>
            ) : (
              <>
                <Circle className="w-4 h-4" />
                <span>تحديد كمشروحة للفوج الحالي ✓</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
