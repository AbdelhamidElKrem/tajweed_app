import { Compass, Star } from 'lucide-react';

function renderMatrixCell(text, isPresentation) {
  const str = String(text ?? '').trim();
  if (!str) return <span className="text-gray-400">—</span>;

  if (str.includes('ممنوع') || str.includes('✗')) {
    return (
      <span
        className={`inline-block px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 border border-rose-300 font-extrabold ${
          isPresentation ? 'text-xs sm:text-sm' : 'text-[11px]'
        }`}
      >
        {str}
      </span>
    );
  }

  if (str.includes('جائز') || str.includes('✓')) {
    return (
      <span
        className={`inline-block px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold ${
          isPresentation ? 'text-xs sm:text-sm' : 'text-[11px]'
        }`}
      >
        {str}
      </span>
    );
  }

  return (
    <span
      className={`text-emerald-950 font-semibold ${
        isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
      }`}
    >
      {str}
    </span>
  );
}

export default function TahriratMatrixBlock({
  block,
  isPresentation = false
}) {
  const columns =
    Array.isArray(block.columns) && block.columns.length > 0
      ? block.columns
      : [
          'مد البدل',
          'ذوات الياء',
          'اللين المهموز / العارض',
          'الحكم والوجه المقروء به'
        ];
  const rows = Array.isArray(block.rows) ? block.rows : [];

  return (
    <div
      className={`bg-white rounded-3xl border-2 border-emerald-800/30 shadow-sm space-y-4 ${
        isPresentation ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 flex items-center justify-center border border-gold-400/50 shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              {block.title || 'جدول التحريرات والأوجه المقروء بها'}
            </h4>
            {block.subtitle && (
              <p className="text-xs sm:text-sm text-gray-600">{block.subtitle}</p>
            )}
          </div>
        </div>

        {block.allowed_ways_count && (
          <span className="px-3 py-1 rounded-xl bg-emerald-800 text-gold-300 text-xs font-extrabold">
            عدد الأوجه الجائزة: {block.allowed_ways_count}
          </span>
        )}
      </div>

      {/* الآية التطبيقية */}
      {block.ayah_example && (
        <div className="rounded-2xl bg-cream-50 border-2 border-gold-400/70 p-4 text-center space-y-1">
          <div className="text-[11px] font-extrabold text-gold-600">
            الآية التطبيقية برواية ورش من طريق الأزرق:
          </div>
          <div
            className={`font-mushaf text-emerald-950 ${
              isPresentation ? 'text-2xl sm:text-3xl leading-[2.3]' : 'text-xl sm:text-2xl leading-[2.2]'
            }`}
          >
            {block.ayah_example}
          </div>
        </div>
      )}

      {/* مصفوفة التحريرات */}
      {rows.length === 0 ? (
        <p className="text-center text-xs text-gray-500 bg-cream-50 p-4 rounded-xl">
          لم تُضَف أوجه تحريرات في هذا الجدول بعد.
        </p>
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
                <th className="px-3 py-3 font-extrabold text-xs sm:text-sm">
                  المرتبة / الترجيح
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-300">
              {rows.map((row, rIdx) => {
                const cells = Array.isArray(row?.cells) ? row.cells : [];
                const preferred = Boolean(row?.is_preferred);
                return (
                  <tr
                    key={rIdx}
                    className={
                      preferred
                        ? 'bg-amber-50/80'
                        : rIdx % 2 === 0
                          ? 'bg-white'
                          : 'bg-cream-50/50'
                    }
                  >
                    {columns.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3.5 py-3 align-middle border-l border-cream-200"
                      >
                        {renderMatrixCell(cells[cIdx], isPresentation)}
                      </td>
                    ))}
                    <td className="px-3 py-3 align-middle">
                      {preferred ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gold-400 text-emerald-950 text-[11px] font-extrabold shadow-sm">
                          <Star className="w-3.5 h-3.5 fill-emerald-950" />
                          <span>المقدم في الأداء</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-gray-500">
                          {row.note || 'وجه مقروء به'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {block.preferred_summary && (
        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-emerald-950 leading-relaxed">
          <span className="font-extrabold">خلاصة الأداء والتقديم: </span>
          <span className={isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'}>
            {block.preferred_summary}
          </span>
        </div>
      )}
    </div>
  );
}
