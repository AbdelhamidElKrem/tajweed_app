import { useMemo, useState } from 'react';
import { CheckCircle2, Eye, RotateCcw } from 'lucide-react';
import {
  getAyahRenderTokens,
  getAyahsInRange,
  getSurahByNumber,
  wordKey
} from '../../utils/warshHelper';

export default function SurahDiscoveryLabBlock({ block }) {
  const [foundKeys, setFoundKeys] = useState([]);
  const [wrongKey, setWrongKey] = useState(null);

  const surah = useMemo(
    () => getSurahByNumber(block.surah_number),
    [block.surah_number]
  );
  const ayahs = useMemo(
    () => getAyahsInRange(block.surah_number, block.from_ayah, block.to_ayah),
    [block.surah_number, block.from_ayah, block.to_ayah]
  );

  const targetKeysSet = useMemo(() => {
    const set = new Set();
    (block.target_words || []).forEach((w) => {
      set.add(wordKey(w.ayah, w.word_index));
    });
    return set;
  }, [block.target_words]);

  const totalTargets = targetKeysSet.size;
  const isComplete = totalTargets > 0 && foundKeys.length === totalTargets;

  function handleWordClick(ayahNum, wIdx) {
    const key = wordKey(ayahNum, wIdx);
    if (targetKeysSet.has(key)) {
      setFoundKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
      setWrongKey(null);
    } else {
      setWrongKey(key);
      setTimeout(() => setWrongKey(null), 500);
    }
  }

  function revealAll() {
    setFoundKeys(Array.from(targetKeysSet));
  }

  function resetLab() {
    setFoundKeys([]);
    setWrongKey(null);
  }

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 pb-3">
        <div>
          <h4 className="text-base sm:text-lg font-extrabold text-emerald-950">
            {block.title || 'مختبر اكتشاف الحكم في السورة'}
          </h4>
          <p className="text-xs text-gray-600">
            {surah.name} • {block.instruction || 'انقر على الكلمات التي تحتوي على الحكم المطلوب'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${
              isComplete
                ? 'bg-emerald-800 text-white border-emerald-800'
                : 'bg-cream-100 text-emerald-950 border-gold-400/50'
            }`}
          >
            المكتشف: {foundKeys.length} / {totalTargets}
          </span>
          <button
            type="button"
            onClick={revealAll}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold border border-emerald-200 transition"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>تلوين الكل</span>
          </button>
          <button
            type="button"
            onClick={resetLab}
            className="p-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-gray-700 transition"
            title="إعادة المحاولة"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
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
                const key = wordKey(ayahObj.ayah, wordIndex);
                const isFound = word ? foundKeys.includes(key) : false;
                const isWrong = word ? wrongKey === key : false;

                const wordNode = !word ? null : (
                  <button
                    type="button"
                    onClick={() => handleWordClick(ayahObj.ayah, wordIndex)}
                    className={`mushaf-word mx-1 transition cursor-pointer ${
                      isFound
                        ? 'bg-emerald-800 text-gold-300 font-bold shadow-sm'
                        : isWrong
                          ? 'bg-rose-100 text-rose-800 ring-1 ring-rose-400'
                          : 'hover:bg-cream-200/80'
                    }`}
                  >
                    {word}
                  </button>
                );

                if (trailingAyahNumber) {
                  return (
                    <span key={key}>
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
                  <span key={key}>
                    {wordNode}{' '}
                  </span>
                );
              })}
            </span>
          );
        })}
      </div>

      {isComplete && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-2.5 rounded-xl text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>أحسنت! تم اكتشاف جميع المواضع المطلوبة في هذا المقطع.</span>
        </div>
      )}
    </div>
  );
}
