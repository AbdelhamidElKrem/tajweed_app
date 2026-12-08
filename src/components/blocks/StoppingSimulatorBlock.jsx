import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  getAyahRenderTokens,
  getAyahsInRange,
  getSurahByNumber,
  wordKey
} from '../../utils/warshHelper';

export default function StoppingSimulatorBlock({ block }) {
  const [isStopped, setIsStopped] = useState(false);

  const surah = useMemo(
    () => getSurahByNumber(block.surah_number),
    [block.surah_number]
  );
  const ayahs = useMemo(
    () => getAyahsInRange(block.surah_number, block.from_ayah, block.to_ayah),
    [block.surah_number, block.from_ayah, block.to_ayah]
  );

  const targetsMap = useMemo(() => {
    const map = {};
    (block.target_words || []).forEach((item) => {
      map[wordKey(item.ayah, item.word_index)] = item;
    });
    return map;
  }, [block.target_words]);

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 pb-3">
        <div>
          <h4 className="text-base sm:text-lg font-extrabold text-emerald-950">
            {block.title || 'محاكي الوصل والوقف'}
          </h4>
          <p className="text-xs text-gray-600">
            {surah.name} • العرب لا تبدأ بساكن ولا تقف على متحرك
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsStopped((v) => !v)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm transition ${
            isStopped
              ? 'bg-gold-400 text-emerald-950 hover:bg-gold-500'
              : 'bg-emerald-800 text-white hover:bg-emerald-900'
          }`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>{isStopped ? 'الحالة الحالية: الوقف' : 'الحالة الحالية: الوصل'}</span>
        </button>
      </div>

      <div
        className="bg-cream-50/70 border border-cream-300 rounded-2xl p-5 font-mushaf mushaf-text text-2xl sm:text-3xl text-gray-900"
        style={{ lineHeight: 2.4, wordSpacing: '0.25em' }}
      >
        {ayahs.map((ayahObj) => {
          const tokens = getAyahRenderTokens(ayahObj.text);
          return (
            <span key={ayahObj.ayah}>
              {tokens.map(({ wordIndex, word, trailingAyahNumber }) => {
                const target = word
                  ? targetsMap[wordKey(ayahObj.ayah, wordIndex)]
                  : null;
                const displayWord = target
                  ? isStopped
                    ? target.waqf_form || word
                    : target.wasl_form || word
                  : word;

                const wordNode = !displayWord ? null : !target ? (
                  <span className="mushaf-word mx-1">{displayWord}</span>
                ) : (
                  <span
                    className={`mushaf-word mx-1 border-2 font-bold transition-all ${
                      isStopped
                        ? 'bg-amber-100 border-gold-500 text-emerald-950'
                        : 'bg-emerald-50 border-emerald-700 text-emerald-900'
                    }`}
                  >
                    {displayWord}
                  </span>
                );

                if (trailingAyahNumber) {
                  return (
                    <span key={`${ayahObj.ayah}-${wordIndex}`}>
                      <span className="inline-block whitespace-nowrap">
                        {wordNode}
                        <span className="inline-block ms-1 px-1 text-emerald-900 select-none">
                          {trailingAyahNumber}
                        </span>
                      </span>{' '}
                    </span>
                  );
                }

                return (
                  <span key={`${ayahObj.ayah}-${wordIndex}`}>
                    {wordNode}{' '}
                  </span>
                );
              })}
            </span>
          );
        })}
      </div>

      {(block.target_words || []).length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {block.target_words.map((item, idx) => (
            <div
              key={idx}
              className="bg-cream-50 border border-cream-300 rounded-xl p-3 text-xs space-y-1"
            >
              <div className="flex items-center justify-between font-bold text-emerald-950">
                <span>{item.rule_label || 'تحول عند الوقف'}</span>
                <span className="text-gold-600">آية {item.ayah}</span>
              </div>
              <div className="mushaf-text text-lg text-emerald-900">
                {item.wasl_form} ⬅ {item.waqf_form}
              </div>
              {item.explanation && (
                <p className="text-gray-600">{item.explanation}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
