import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import {
  getAyahWords,
  getAyahsInRange,
  getSurahByNumber,
  wordKey
} from '../../utils/warshHelper';

export default function AnnotatedVersesBlock({ block }) {
  const surah = useMemo(
    () => getSurahByNumber(block.surah_number),
    [block.surah_number]
  );
  const ayahs = useMemo(
    () => getAyahsInRange(block.surah_number, block.from_ayah, block.to_ayah),
    [block.surah_number, block.from_ayah, block.to_ayah]
  );

  const annotationsMap = useMemo(() => {
    const map = {};
    (block.target_words || []).forEach((item) => {
      map[wordKey(item.ayah, item.word_index)] = item;
    });
    return map;
  }, [block.target_words]);

  const [activeNote, setActiveNote] = useState(
    () => (block.target_words && block.target_words[0]) || null
  );

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div>
          <h4 className="text-base sm:text-lg font-extrabold text-emerald-950">
            {block.title || 'تشريح الآيات ونقاط الضبط'}
          </h4>
          <p className="text-xs text-gray-600">
            {surah.name} • اضغط على الكلمات المضيئة لعرض الشرح
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-xs font-bold">
          رواية ورش عن نافع
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 bg-cream-50/70 border border-cream-300 rounded-2xl p-5 mushaf-text text-2xl sm:text-3xl leading-[2.6] text-gray-900">
          {ayahs.map((ayahObj) => {
            const words = getAyahWords(ayahObj.text);
            return (
              <span key={ayahObj.ayah}>
                {words.map((word, wIdx) => {
                  const ann = annotationsMap[wordKey(ayahObj.ayah, wIdx)];
                  const isActive =
                    activeNote &&
                    activeNote.ayah === ayahObj.ayah &&
                    activeNote.word_index === wIdx;

                  if (!ann) {
                    return <span key={`${ayahObj.ayah}-${wIdx}`}>{word} </span>;
                  }

                  const color = ann.color || '#065F46';
                  return (
                    <span key={`${ayahObj.ayah}-${wIdx}`}>
                      <button
                        type="button"
                        onClick={() => setActiveNote({ ...ann, wordText: word })}
                        style={{
                          backgroundColor: isActive ? color : `${color}1F`,
                          color: isActive ? '#FFFFFF' : '#1F2937',
                          borderColor: color
                        }}
                        className="inline-flex items-center px-2.5 py-0.5 mx-0.5 rounded-xl border-2 font-bold transition shadow-sm cursor-pointer"
                      >
                        {word}
                      </button>{' '}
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

        <div className="lg:col-span-5 bg-cream-50 border-2 border-gold-400/50 rounded-2xl p-5 min-h-[160px] flex flex-col justify-center space-y-2.5">
          {activeNote ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="px-2.5 py-1 rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: activeNote.color || '#065F46' }}
                >
                  {activeNote.badge || 'ضبط ورش'}
                </span>
                <span className="text-xs font-bold text-gray-500">
                  آية {activeNote.ayah}
                </span>
              </div>
              <h5 className="text-base font-extrabold text-emerald-950">
                {activeNote.title}
              </h5>
              <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                {activeNote.explanation}
              </p>
            </>
          ) : (
            <div className="text-center text-xs text-gray-500 space-y-1">
              <Info className="w-6 h-6 text-gold-600 mx-auto" />
              <p>اختر أي موضع ملون في الآية لعرض شرحه التفصيلي</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
