import { useState } from 'react';
import { BookOpenCheck, ChevronDown, ChevronUp, KeyRound, ListOrdered } from 'lucide-react';

function resolveBadges(block) {
  if (Array.isArray(block.letters_or_badges) && block.letters_or_badges.length > 0) {
    return block.letters_or_badges.filter((x) => String(x || '').trim());
  }
  const phrase = (block.mnemonic_phrase || '').trim();
  if (!phrase) return [];
  return phrase
    .split(/\s+/)
    .map((word) => word.trim().charAt(0))
    .filter(Boolean);
}

export default function StructuredPrinciplesBlock({
  block,
  isPresentation = false
}) {
  const principles = Array.isArray(block.principles) ? block.principles : [];
  const [expandedIndices, setExpandedIndices] = useState({});
  const badges = resolveBadges(block);

  const hasDualDef = Boolean(
    (block.linguistic_def || '').trim() || (block.technical_def || '').trim()
  );

  const allExpanded =
    principles.length > 0 &&
    principles.every((_, idx) => Boolean(expandedIndices[idx]));

  function toggleAll() {
    if (allExpanded) {
      setExpandedIndices({});
    } else {
      const next = {};
      principles.forEach((_, idx) => {
        next[idx] = true;
      });
      setExpandedIndices(next);
    }
  }

  return (
    <div
      className={`bg-white rounded-3xl border-2 border-emerald-800/30 shadow-sm space-y-5 ${
        isPresentation ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
      }`}
    >
      {/* العنوان */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 flex items-center justify-center border border-gold-400/50 shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              {block.title || 'المبادئ والتعريفات والتقسيمات'}
            </h4>
            {block.term_subtitle && (
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                {block.term_subtitle}
              </p>
            )}
          </div>
        </div>

        <span className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-extrabold">
          المبادئ والتعريفات
        </span>
      </div>

      {/* التعريف المزدوج: لغةً واصطلاحاً */}
      {hasDualDef && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border-2 border-emerald-700/35 bg-emerald-50/40 p-4 sm:p-5 space-y-2">
            <span className="inline-block px-3 py-1 rounded-lg bg-emerald-800 text-white text-xs font-extrabold">
              لغةً
            </span>
            <p
              className={`text-gray-800 leading-relaxed font-medium ${
                isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
              }`}
            >
              {block.linguistic_def || '—'}
            </p>
          </div>

          <div className="rounded-2xl border-2 border-gold-400/70 bg-cream-50 p-4 sm:p-5 space-y-2">
            <span className="inline-block px-3 py-1 rounded-lg bg-gold-400 text-emerald-950 text-xs font-extrabold">
              اصطلاحاً
            </span>
            <p
              className={`text-gray-800 leading-relaxed font-medium ${
                isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
              }`}
            >
              {block.technical_def || '—'}
            </p>
          </div>
        </div>
      )}

      {/* القائمة المرقمة القابلة للتوسيع */}
      {principles.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-emerald-950">
              <ListOrdered className="w-4 h-4 text-gold-600" />
              <span>
                {block.principles_title || 'العناصر والمبادئ الأساسية'} ({principles.length})
              </span>
            </div>

            <button
              type="button"
              onClick={toggleAll}
              className="px-3 py-1 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 border border-cream-300 text-xs font-bold transition"
            >
              {allExpanded ? 'طيّ التفاصيل' : 'توسيع جميع البنود'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {principles.map((item, idx) => {
              const hasDetails = Boolean((item.details || '').trim());
              const isOpen = isPresentation || Boolean(expandedIndices[idx]);

              return (
                <div
                  key={idx}
                  className={`rounded-2xl border transition p-3.5 sm:p-4 space-y-2 ${
                    isOpen
                      ? 'bg-cream-50 border-emerald-700/40 shadow-sm'
                      : 'bg-cream-50/50 border-cream-300 hover:border-emerald-700/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span className="w-7 h-7 rounded-xl bg-emerald-800 text-gold-300 flex items-center justify-center text-xs font-extrabold shrink-0">
                        {idx + 1}
                      </span>
                      <div>
                        <h5
                          className={`font-extrabold text-emerald-950 ${
                            isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                          }`}
                        >
                          {item.title}
                        </h5>
                        {item.summary && (
                          <p
                            className={`text-gray-700 mt-0.5 leading-relaxed ${
                              isPresentation ? 'text-sm sm:text-base' : 'text-xs'
                            }`}
                          >
                            {item.summary}
                          </p>
                        )}
                      </div>
                    </div>

                    {hasDetails && !isPresentation && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIndices((prev) => ({
                            ...prev,
                            [idx]: !prev[idx]
                          }))
                        }
                        className="p-1 rounded-lg bg-white border border-cream-300 text-emerald-800 shrink-0"
                        title="عرض / إخفاء التفاصيل"
                      >
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>

                  {hasDetails && isOpen && (
                    <div
                      className={`pt-2 border-t border-cream-200 text-emerald-950 bg-white/80 rounded-xl p-2.5 leading-relaxed ${
                        isPresentation ? 'text-sm sm:text-base' : 'text-xs'
                      }`}
                    >
                      {item.details}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* قسم الحروف / الشروط والجملة الجامعة */}
      {(block.mnemonic_phrase || badges.length > 0) && (
        <div className="rounded-2xl bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white border-2 border-gold-400/60 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-gold-300">
              <KeyRound className="w-4 h-4" />
              <span>{block.conditions_title || 'الحروف / الشروط والضابط الجامع'}</span>
            </span>

            {block.mnemonic_phrase && (
              <span
                className={`font-extrabold text-cream-50 bg-emerald-950/70 border border-gold-400/40 px-3 py-1 rounded-xl ${
                  isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                }`}
              >
                {block.mnemonic_phrase}
              </span>
            )}
          </div>

          {badges.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {badges.map((item, idx) => (
                <span
                  key={idx}
                  className={`inline-flex items-center justify-center rounded-xl bg-gold-400 text-emerald-950 font-extrabold shadow-sm border border-cream-50/40 ${
                    isPresentation
                      ? 'min-w-[2.75rem] px-3.5 py-2 text-base sm:text-lg'
                      : 'min-w-[2.25rem] px-3 py-1.5 text-xs sm:text-sm'
                  }`}
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
