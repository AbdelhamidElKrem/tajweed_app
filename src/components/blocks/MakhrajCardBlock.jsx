import { AudioLines, Image as ImageIcon, Tag } from 'lucide-react';

export default function MakhrajCardBlock({ block, isPresentation = false }) {
  const letters = Array.isArray(block.letters) ? block.letters : [];

  return (
    <div
      className={`bg-white rounded-3xl border-2 border-emerald-800/30 shadow-sm space-y-4 ${
        isPresentation ? 'p-6 sm:p-8' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 flex items-center justify-center border border-gold-400/50 shrink-0">
            <AudioLines className="w-5 h-5" />
          </div>
          <div>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              {block.title || 'بطاقة مخرج الحرف التشريحية'}
            </h4>
            {block.general_makhraj && (
              <p className="text-xs sm:text-sm font-bold text-emerald-800">
                المخرج العام: {block.general_makhraj}
              </p>
            )}
          </div>
        </div>

        {block.nickname && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gold-400 text-emerald-950 text-xs font-extrabold shadow-sm">
            <Tag className="w-3.5 h-3.5" />
            <span>{block.nickname}</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* الصورة التشريحية للمخرج */}
        <div className="lg:col-span-5 bg-cream-50 border-2 border-cream-300 rounded-2xl p-3 flex items-center justify-center min-h-[220px] overflow-hidden">
          {block.image_url ? (
            <img
              src={block.image_url}
              alt={block.title || 'الرسم التشريحي للمخرج'}
              className="max-h-72 w-auto object-contain rounded-xl"
            />
          ) : (
            <div className="text-center space-y-2 text-gray-500 p-4">
              <ImageIcon className="w-10 h-10 text-gold-500/70 mx-auto" />
              <p className="text-xs font-bold text-emerald-950">
                مكان الرسم التشريحي للمخرج (اللسان / الحلق / الشفتان)
              </p>
              <p className="text-[11px]">
                أضِف صورة من محرر الدرس أو الصق رابط الرسم التشريحي لتظهر هنا بوضوح.
              </p>
            </div>
          )}
        </div>

        {/* تفاصيل المخرج والحروف */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-emerald-50/60 border border-emerald-700/25 p-3.5 space-y-1">
              <div className="text-[11px] font-extrabold text-emerald-800">
                المخرج العام
              </div>
              <div
                className={`font-extrabold text-emerald-950 ${
                  isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                }`}
              >
                {block.general_makhraj || '—'}
              </div>
            </div>

            <div className="rounded-2xl bg-cream-50 border border-gold-400/60 p-3.5 space-y-1">
              <div className="text-[11px] font-extrabold text-gold-600">
                المخرج الخاص الدقيق
              </div>
              <div
                className={`font-extrabold text-emerald-950 ${
                  isPresentation ? 'text-base sm:text-lg' : 'text-xs sm:text-sm'
                }`}
              >
                {block.specific_makhraj || '—'}
              </div>
            </div>
          </div>

          {letters.length > 0 && (
            <div className="rounded-2xl bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white p-4 space-y-2 border border-gold-400/50">
              <div className="text-xs font-extrabold text-gold-300">
                الحروف الخارجة من هذا المخرج:
              </div>
              <div className="flex flex-wrap gap-2">
                {letters.map((ltr, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex items-center justify-center rounded-xl bg-gold-400 text-emerald-950 font-mushaf font-normal shadow-sm ${
                      isPresentation
                        ? 'min-w-[3rem] px-4 py-1.5 text-2xl'
                        : 'min-w-[2.5rem] px-3 py-1 text-xl'
                    }`}
                  >
                    {ltr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {block.articulation_note && (
            <div className="rounded-2xl bg-cream-50/80 border border-cream-300 p-3.5 text-gray-800 leading-relaxed">
              <span className="font-extrabold text-emerald-950">
                آلية النطق والصفات المصاحبة:{' '}
              </span>
              <span className={isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'}>
                {block.articulation_note}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
