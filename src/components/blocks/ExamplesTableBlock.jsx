import { useState } from 'react';
import { Eye, EyeOff, Table2 } from 'lucide-react';

/**
 * تنسيق محتوى الخلية مع إبراز الكلمات الموضوعة بين [...] أو «...» باللون الأخضر/الذهبي دون تعديل النص نفسه
 */
function renderHighlightedCell(text, isMushafCol, isPresentation) {
  const str = String(text ?? '');
  if (!str.trim()) return <span className="text-gray-400">—</span>;

  const parts = str.split(/(\[[^\]]+\]|\{[^}]+\})/g);
  return (
    <span
      className={
        isMushafCol
          ? `font-mushaf font-normal text-emerald-950 ${
              isPresentation ? 'text-2xl sm:text-3xl leading-[2.2]' : 'text-xl sm:text-2xl leading-[2.1]'
            }`
          : `${isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'} text-gray-800 font-medium`
      }
    >
      {parts.map((part, idx) => {
        if (part.startsWith('[') && part.endsWith(']')) {
          const inner = part.slice(1, -1);
          return (
            <span
              key={idx}
              className="px-1.5 py-0.5 mx-0.5 rounded-lg bg-gold-400/30 border border-gold-500/70 text-emerald-950 font-bold"
            >
              {inner}
            </span>
          );
        }
        if (part.startsWith('{') && part.endsWith('}')) {
          const inner = part.slice(1, -1);
          return (
            <span
              key={idx}
              className="px-1.5 py-0.5 mx-0.5 rounded-lg bg-emerald-100 border border-emerald-500/70 text-emerald-950 font-bold"
            >
              {inner}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </span>
  );
}

export default function ExamplesTableBlock({ block, isPresentation = false }) {
  const columns =
    Array.isArray(block.columns) && block.columns.length > 0
      ? block.columns
      : ['الحرف / الحالة', 'مثال من كلمة', 'مثال من كلمتين', 'طريقة النطق'];
  const rows = Array.isArray(block.rows) ? block.rows : [];
  const mushafCols = new Set(
    Array.isArray(block.mushaf_columns) ? block.mushaf_columns : [1, 2]
  );

  // تحديد عمود «طريقة النطق» القابل للإخفاء أثناء الشرح
  const pronColIndex =
    block.pronunciation_col_index !== undefined &&
    block.pronunciation_col_index !== null &&
    Number(block.pronunciation_col_index) >= 0
      ? Number(block.pronunciation_col_index)
      : columns.findIndex((c) => /نطق|حكم|صفة/.test(c));

  const [hidePronunciation, setHidePronunciation] = useState(false);
  const [revealedRows, setRevealedRows] = useState({});

  function toggleRowReveal(rIdx) {
    setRevealedRows((prev) => ({ ...prev, [rIdx]: !prev[rIdx] }));
  }

  return (
    <div
      className={`bg-white rounded-3xl border-2 border-emerald-800/30 shadow-sm space-y-4 ${
        isPresentation ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-800 text-gold-400 flex items-center justify-center shrink-0">
            <Table2 className="w-5 h-5" />
          </div>
          <div>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              {block.title || 'جدول الأمثلة التجويدية المقارن'}
            </h4>
            {block.subtitle && (
              <p className="text-xs sm:text-sm text-gray-600">{block.subtitle}</p>
            )}
          </div>
        </div>

        {pronColIndex >= 0 && pronColIndex < columns.length && (
          <button
            type="button"
            onClick={() => {
              setHidePronunciation((v) => !v);
              setRevealedRows({});
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
              hidePronunciation
                ? 'bg-gold-400 text-emerald-950 border-gold-500 shadow-sm'
                : 'bg-cream-100 hover:bg-cream-200 text-emerald-950 border-cream-300'
            }`}
          >
            {hidePronunciation ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>إظهار عمود «{columns[pronColIndex]}»</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>إخفاء «{columns[pronColIndex]}» للاختبار</span>
              </>
            )}
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="bg-cream-50 border border-cream-300 rounded-2xl p-6 text-center text-xs text-gray-500">
          لم تُضَف صفوف أمثلة في هذا الجدول بعد.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-cream-300">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-gold-300">
                {columns.map((col, cIdx) => (
                  <th
                    key={cIdx}
                    className={`px-3.5 py-3 font-extrabold border-l border-emerald-800/60 last:border-l-0 ${
                      isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-300">
              {rows.map((row, rIdx) => {
                const cells = Array.isArray(row?.cells) ? row.cells : [];
                return (
                  <tr
                    key={rIdx}
                    className={
                      rIdx % 2 === 0 ? 'bg-white' : 'bg-cream-50/70'
                    }
                  >
                    {columns.map((_, cIdx) => {
                      const isHiddenPron =
                        hidePronunciation &&
                        cIdx === pronColIndex &&
                        !revealedRows[rIdx];
                      const isMushaf = mushafCols.has(cIdx);

                      return (
                        <td
                          key={cIdx}
                          className="px-3.5 py-3 align-middle border-l border-cream-200 last:border-l-0"
                        >
                          {isHiddenPron ? (
                            <button
                              type="button"
                              onClick={() => toggleRowReveal(rIdx)}
                              className="px-3 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-extrabold transition"
                            >
                              اضغط لكشف الإجابة 👁️
                            </button>
                          ) : (
                            renderHighlightedCell(
                              cells[cIdx],
                              isMushaf,
                              isPresentation
                            )
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
