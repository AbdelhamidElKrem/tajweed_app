import { GitBranch } from 'lucide-react';

const BRANCH_COLORS = [
  'border-emerald-700 bg-emerald-50/50 text-emerald-950',
  'border-gold-500 bg-amber-50/50 text-emerald-950',
  'border-sky-600 bg-sky-50/50 text-sky-950',
  'border-purple-600 bg-purple-50/50 text-purple-950'
];

export default function ConceptTreeBlock({ block, isPresentation = false }) {
  const branches = Array.isArray(block.branches) ? block.branches : [];
  const colCls =
    branches.length >= 4
      ? 'lg:grid-cols-4'
      : branches.length === 3
        ? 'lg:grid-cols-3'
        : 'lg:grid-cols-2';

  return (
    <div
      className={`bg-white rounded-3xl border-2 border-emerald-800/30 shadow-sm space-y-5 ${
        isPresentation ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 flex items-center justify-center border border-gold-400/50 shrink-0">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              {block.title || 'التشجير والمخطط الذهني'}
            </h4>
            {block.subtitle && (
              <p className="text-xs sm:text-sm text-gray-600">{block.subtitle}</p>
            )}
          </div>
        </div>

        <span className="px-3 py-1 rounded-xl bg-cream-100 text-emerald-950 border border-gold-400/50 text-xs font-extrabold">
          التشجير والخريطة الذهنية
        </span>
      </div>

      {/* الجذر الرئيسي */}
      <div className="flex flex-col items-center">
        <div className="rounded-2xl bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white border-2 border-gold-400 px-6 py-3.5 text-center shadow-md max-w-xl w-full">
          <div
            className={`font-extrabold text-gold-300 ${
              isPresentation ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'
            }`}
          >
            {block.root_title || block.title || 'الأصل الرئيسي'}
          </div>
          {block.root_subtitle && (
            <p className="text-xs text-emerald-100/85 mt-1">
              {block.root_subtitle}
            </p>
          )}
        </div>

        {branches.length > 0 && (
          <>
            <div className="w-0.5 h-6 bg-gold-500" />
            <div className="hidden lg:block w-3/4 h-0.5 bg-gold-400/80" />
          </>
        )}
      </div>

      {/* الفروع المتفرعة */}
      {branches.length === 0 ? (
        <p className="text-center text-xs text-gray-500 bg-cream-50 p-4 rounded-xl">
          أضف الفروع من محرر الدرس لبناء الشجرة التصنيفية.
        </p>
      ) : (
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${colCls} gap-4`}>
          {branches.map((br, idx) => {
            const cls = BRANCH_COLORS[idx % BRANCH_COLORS.length];
            const items = Array.isArray(br.items) ? br.items : [];

            return (
              <div
                key={idx}
                className={`rounded-2xl border-2 p-4 space-y-2.5 flex flex-col ${cls}`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-2">
                  <h5
                    className={`font-extrabold ${
                      isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {br.title}
                  </h5>
                  {br.badge && (
                    <span className="px-2 py-0.5 rounded-lg bg-white border border-black/10 text-[10px] font-extrabold text-emerald-950 shrink-0">
                      {br.badge}
                    </span>
                  )}
                </div>

                {br.subtitle && (
                  <p className="text-xs text-gray-700 leading-relaxed">
                    {br.subtitle}
                  </p>
                )}

                {items.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {items.map((it, iIdx) => (
                      <span
                        key={iIdx}
                        className={`px-2.5 py-1 rounded-xl bg-white border border-cream-300 font-bold text-emerald-950 shadow-sm ${
                          isPresentation ? 'text-sm' : 'text-xs'
                        }`}
                      >
                        {it}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
