import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  getAyahWords,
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

      <div className="bg-cream-50/70 border border-cream-300 rounded-2xl p-5 mushaf-text text-2xl sm:text-3xl leading-[2.6] text-gray-900">
        {ayahs.map((ayahObj) => {
          const words = getAyahWords(ayahObj.text);
          return (
            <span key={ayahObj.ayah}>
              {words.map((word, wIdx) => {
                const target = targetsMap[wordKey(ayahObj.ayah, wIdx)];
                if (!target) {
                  return <span key={`${ayahObj.ayah}-${wIdx}`}>{word} </span>;
                }

                const displayWord = isStopped
                  ? target.waqf_form || word
                  : target.wasl_form || word;

                return (
                  <span key={`${ayahObj.ayah}-${wIdx}`}>
                    <span
                      className={`inline-block px-2.5 py-0.5 mx-0.5 rounded-xl border-2 font-bold transition-all ${
                        isStopped
                          ? 'bg-amber-100 border-gold-500 text-emerald-950'
                          : 'bg-emerald-50 border-emerald-700 text-emerald-900'
                      }`}
                    >
                      {displayWord}
                    </span>{' '}
                  </span>
                );
              })}
              <span className="inline-flex items-center justify-center w-6 h-6 mx-1 rounded-full border border-gold-500 text-xs font-sans font-extrabold text-emerald-950 bg-white align-middle">
                {ayahObj.ayah}
              </span>{' '}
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
