import { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import {
  getAyahRenderTokens,
  getAyahsInRange,
  getSurahByNumber,
  wordKey
} from '../../utils/warshHelper';

export default function InteractiveQuizBlock({ block, onScoreChange }) {
  const quizType = block.quiz_type || 'mcq'; // 'mcq' | 'extraction'

  // حالة الاختيار من متعدد
  const [selectedOption, setSelectedOption] = useState(null);

  // حالة الاستخراج العملي من الآية
  const [pickedKeys, setPickedKeys] = useState([]);
  const [submittedExtraction, setSubmittedExtraction] = useState(false);

  const surah = useMemo(
    () =>
      quizType === 'extraction'
        ? getSurahByNumber(block.surah_number)
        : null,
    [quizType, block.surah_number]
  );

  const ayahs = useMemo(
    () =>
      quizType === 'extraction'
        ? getAyahsInRange(block.surah_number, block.from_ayah, block.to_ayah)
        : [],
    [quizType, block.surah_number, block.from_ayah, block.to_ayah]
  );

  const targetKeysSet = useMemo(() => {
    const set = new Set();
    (block.target_words || []).forEach((w) => {
      set.add(wordKey(w.ayah, w.word_index));
    });
    return set;
  }, [block.target_words]);

  function handleSelectMcq(idx) {
    setSelectedOption(idx);
    const isCorrect = idx === Number(block.correct_index);
    if (onScoreChange) {
      onScoreChange(isCorrect ? 100 : 0);
    }
  }

  function toggleExtractionWord(ayahNum, wIdx) {
    if (submittedExtraction) return;
    const key = wordKey(ayahNum, wIdx);
    setPickedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function submitExtraction() {
    setSubmittedExtraction(true);
    if (targetKeysSet.size === 0) return;

    const correctHits = pickedKeys.filter((k) => targetKeysSet.has(k)).length;
    const wrongHits = pickedKeys.filter((k) => !targetKeysSet.has(k)).length;
    const rawScore = Math.max(
      0,
      Math.round(((correctHits - wrongHits * 0.5) / targetKeysSet.size) * 100)
    );
    if (onScoreChange) {
      onScoreChange(Math.min(100, rawScore));
    }
  }

  function resetExtraction() {
    setPickedKeys([]);
    setSubmittedExtraction(false);
  }

  return (
    <div className="bg-white rounded-3xl border-2 border-gold-400/60 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <h4 className="text-base sm:text-lg font-extrabold text-emerald-950 flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-gold-600" />
          <span>{block.title || 'تمرين تفاعلي'}</span>
        </h4>
        <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold">
          {quizType === 'mcq' ? 'اختيار من متعدد' : 'استخراج عملي من الآية'}
        </span>
      </div>

      <p className="text-sm font-bold text-gray-800">{block.question}</p>

      {quizType === 'mcq' ? (
        <div className="space-y-2.5">
          {(block.options || []).map((opt, idx) => {
            const isChosen = selectedOption === idx;
            const isCorrect = idx === Number(block.correct_index);
            const showResult = selectedOption !== null;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectMcq(idx)}
                className={`w-full text-right px-4 py-3 rounded-xl border-2 text-xs sm:text-sm font-bold transition flex items-center justify-between ${
                  showResult && isCorrect
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                    : showResult && isChosen && !isCorrect
                      ? 'bg-rose-50 border-rose-500 text-rose-900'
                      : 'bg-cream-50/60 border-cream-300 hover:border-emerald-800/50 text-gray-800'
                }`}
              >
                <span>{opt}</span>
                {showResult && isCorrect && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                )}
                {showResult && isChosen && !isCorrect && (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
              </button>
            );
          })}

          {selectedOption !== null && block.explanation && (
            <div className="bg-cream-100 border border-gold-400/50 rounded-xl p-3 text-xs text-emerald-950">
              {block.explanation}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-xs text-gray-500">
            {surah?.name} • انقر على الكلمات المطلوبة ثم اضغط «تحقق من الاستخراج»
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
                    const isPicked = word ? pickedKeys.includes(key) : false;
                    const isTarget = word ? targetKeysSet.has(key) : false;

                    let cls = 'hover:bg-cream-200/80';
                    if (!submittedExtraction && isPicked) {
                      cls = 'bg-gold-400/35 ring-2 ring-gold-500 font-bold';
                    } else if (submittedExtraction) {
                      if (isTarget && isPicked) {
                        cls = 'bg-emerald-700 text-white font-bold';
                      } else if (isTarget && !isPicked) {
                        cls = 'bg-amber-100 border-2 border-amber-500 text-amber-950';
                      } else if (!isTarget && isPicked) {
                        cls = 'bg-rose-100 border-2 border-rose-500 text-rose-900';
                      }
                    }

                    const wordNode = !word ? null : (
                      <button
                        type="button"
                        onClick={() => toggleExtractionWord(ayahObj.ayah, wordIndex)}
                        className={`mushaf-word mx-1 transition cursor-pointer ${cls}`}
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!submittedExtraction ? (
              <button
                type="button"
                onClick={submitExtraction}
                disabled={pickedKeys.length === 0}
                className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white text-xs font-bold shadow transition"
              >
                تحقق من الاستخراج ({pickedKeys.length} محدد)
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                  الأخضر: إجابة صحيحة • البرتقالي: موضع فاتك • الأحمر: موضع غير مطلوب
                </span>
                <button
                  type="button"
                  onClick={resetExtraction}
                  className="px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-xs font-bold text-gray-800"
                >
                  إعادة المحاولة
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
