import { Feather, Info } from 'lucide-react';

export default function PoetryWitnessBlock({ block, isPresentation = false }) {
  const verses = Array.isArray(block.verses) ? block.verses : [];

  return (
    <div
      className={`rounded-3xl border-2 border-gold-400/80 bg-gradient-to-b from-cream-50 via-white to-cream-50/60 shadow-sm space-y-5 ${
        isPresentation ? 'p-6 sm:p-9' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold-400/35 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 border border-gold-400/60 flex items-center justify-center shrink-0">
            <Feather className="w-5 h-5" />
          </div>
          <div>
            <h4
              className={`font-extrabold text-emerald-950 ${
                isPresentation ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
              }`}
            >
              {block.title || 'شاهد من المتون التجويدية'}
            </h4>
            {block.poet_and_poem && (
              <p className="text-xs sm:text-sm font-bold text-gold-600 mt-0.5">
                {block.poet_and_poem}
              </p>
            )}
          </div>
        </div>

        <span className="px-3 py-1 rounded-xl bg-amber-100/80 text-emerald-950 border border-gold-400/50 text-xs font-extrabold">
          شواهد المتون
        </span>
      </div>

      {/* الإطار التراثي الذهبي للأبيات الشعرية */}
      <div className="rounded-2xl border-2 border-gold-400/60 bg-cream-100/50 p-4 sm:p-6 shadow-inner space-y-2 max-h-[65vh] overflow-y-auto">
        {verses.length === 0 ? (
          <p className="text-center text-xs text-gray-500">
            لم تُضَف أبيات شعرية بعد.
          </p>
        ) : (
          verses.map((v, idx) => (
            <div
              key={idx}
              className={`grid grid-cols-1 md:grid-cols-12 gap-2 sm:gap-3 items-center py-2 px-2 rounded-xl border-b border-gold-400/25 last:border-b-0 ${
                verses.length > 4 && idx % 2 === 1 ? 'bg-white/60' : ''
              }`}
            >
              {verses.length > 1 ? (
                <div className="hidden md:flex md:col-span-1 items-center justify-center">
                  <span className="w-6 h-6 rounded-full bg-cream-200 text-emerald-950 text-[11px] font-extrabold flex items-center justify-center">
                    {idx + 1}
                  </span>
                </div>
              ) : (
                <div className="hidden md:block md:col-span-1" />
              )}

              <div
                className={`md:col-span-5 text-center md:text-left font-quran font-bold text-emerald-950 leading-[2] ${
                  isPresentation ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                }`}
              >
                {v.sadr}
              </div>

              <div className="hidden md:flex md:col-span-1 items-center justify-center text-gold-500 font-bold select-none">
                ✦
              </div>

              <div
                className={`md:col-span-5 text-center md:text-right font-quran font-bold text-emerald-950 leading-[2] ${
                  isPresentation ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                }`}
              >
                {v.ajuz}
              </div>
            </div>
          ))
        )}
      </div>

      {block.explanation && (
        <div className="flex items-start gap-2.5 bg-white border border-emerald-800/20 rounded-2xl p-4 text-gray-700 leading-relaxed">
          <Info className="w-4 h-4 text-emerald-800 shrink-0 mt-1" />
          <p className={isPresentation ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'}>
            {block.explanation}
          </p>
        </div>
      )}
    </div>
  );
}
