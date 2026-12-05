import { useEffect, useMemo, useRef } from 'react';
import warshQuran from '../data/warsh_quran.json';
import { getRuleByCategory } from '../data/tajweedRules';

const QUICK_SURAHS = [
  { number: 1, label: 'الفاتحة' },
  { number: 87, label: 'الأعلى' },
  { number: 93, label: 'الضحى' },
  { number: 112, label: 'الإخلاص' },
  { number: 113, label: 'الفلق' },
  { number: 114, label: 'الناس' }
];

export default function WarshMushafViewer({
  surahNumber,
  onSelectSurah,
  corrections = [],
  showHighlights = true,
  interactiveMode = 'view', // 'teacher' | 'view'
  selectedAyah = null,
  selectedWordIndices = [],
  onToggleWord,
  focusedAyah = null,
  onClickCorrection
}) {
  const ayahRefs = useRef({});

  const surah = useMemo(
    () =>
      warshQuran.surahs.find((s) => s.number === Number(surahNumber)) ||
      warshQuran.surahs[0],
    [surahNumber]
  );

  // التمرير التلقائي للآية المستهدفة عند النقر على تنبيه
  useEffect(() => {
    if (!focusedAyah) return;
    const el = ayahRefs.current[focusedAyah];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focusedAyah, surahNumber]);

  // فهرسة التصحيحات الخاصة بالسورة الحالية حسب رقم الآية ورقم الكلمة
  const correctionsByAyahWord = useMemo(() => {
    const map = {};
    if (!showHighlights) return map;

    corrections
      .filter((c) => Number(c.surah_number) === surah.number)
      .forEach((c) => {
        const ayahKey = Number(c.ayah_number);
        if (!map[ayahKey]) map[ayahKey] = {};
        const indices = Array.isArray(c.word_indices) ? c.word_indices : [];
        indices.forEach((wIdx) => {
          map[ayahKey][Number(wIdx)] = c;
        });
      });
    return map;
  }, [corrections, surah.number, showHighlights]);

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/40 shadow-sm overflow-hidden">
      {/* شريط اختيار السورة */}
      <div className="bg-cream-100 border-b border-cream-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-bold text-emerald-950">السورة:</label>
          <select
            value={surah.number}
            onChange={(e) => onSelectSurah(Number(e.target.value))}
            className="bg-white border border-emerald-800/30 rounded-xl px-3 py-1.5 text-sm font-bold text-emerald-950 focus:outline-none focus:border-emerald-800 cursor-pointer"
          >
            {warshQuran.surahs.map((s) => (
              <option key={s.number} value={s.number}>
                {String(s.number).padStart(3, '0')} — {s.name} ({s.ayahs.length} آية)
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_SURAHS.map((q) => (
            <button
              key={q.number}
              type="button"
              onClick={() => onSelectSurah(q.number)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                surah.number === q.number
                  ? 'bg-emerald-800 text-white'
                  : 'bg-white text-emerald-900 border border-cream-300 hover:bg-emerald-50'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
      </div>

      {/* إطار عرض الآيات برواية ورش */}
      <div className="p-5 sm:p-8 max-h-[62vh] overflow-y-auto space-y-6">
        <div className="text-center border-b border-gold-400/40 pb-4 space-y-2">
          <h3 className="mushaf-text text-2xl sm:text-3xl font-bold text-emerald-950">
            {surah.name}
          </h3>
          <div className="text-xs text-gray-500">
            رواية ورش عن نافع من طريق الأزرق • {surah.revelation} • {surah.ayahs.length} آيات
          </div>
          {surah.number !== 1 && surah.number !== 9 && (
            <div className="mushaf-text text-xl sm:text-2xl text-emerald-900 pt-2">
              بِسْمِ اِ۬للَّهِ اِ۬لرَّحْمَٰنِ اِ۬لرَّحِيمِ
            </div>
          )}
        </div>

        <div className="mushaf-text text-2xl sm:text-3xl leading-[2.7] text-gray-900 text-justify">
          {surah.ayahs.map((ayahObj) => {
            const words = ayahObj.text.trim().split(/\s+/);
            const isFocused = Number(focusedAyah) === ayahObj.ayah;

            return (
              <span
                key={ayahObj.ayah}
                ref={(el) => {
                  ayahRefs.current[ayahObj.ayah] = el;
                }}
                className={`inline rounded-xl transition-colors duration-300 ${
                  isFocused ? 'bg-gold-400/20 ring-2 ring-gold-400/60 px-1' : ''
                }`}
              >
                {words.map((word, wIdx) => {
                  const correction = correctionsByAyahWord[ayahObj.ayah]?.[wIdx];
                  const isSelected =
                    interactiveMode === 'teacher' &&
                    selectedAyah === ayahObj.ayah &&
                    selectedWordIndices.includes(wIdx);

                  const ruleInfo = correction
                    ? getRuleByCategory(correction.rule_category)
                    : null;

                  const highlightStyle = correction
                    ? {
                        backgroundColor: correction.is_resolved
                          ? 'rgba(16, 185, 129, 0.14)'
                          : ruleInfo.bgLight,
                        borderBottom: `3px solid ${
                          correction.is_resolved
                            ? '#10B981'
                            : correction.highlight_color || ruleInfo.color
                        }`,
                        textDecoration: correction.is_resolved ? 'none' : 'none'
                      }
                    : isSelected
                      ? {
                          backgroundColor: 'rgba(212, 175, 55, 0.32)',
                          outline: '2px solid #B59020'
                        }
                      : undefined;

                  return (
                    <span key={`${ayahObj.ayah}-${wIdx}`}>
                      <span
                        onClick={() => {
                          if (interactiveMode === 'teacher' && onToggleWord) {
                            onToggleWord(ayahObj.ayah, wIdx, word, correction || null);
                          } else if (correction && onClickCorrection) {
                            onClickCorrection(correction);
                          }
                        }}
                        style={highlightStyle}
                        title={
                          correction
                            ? `${ruleInfo.label}${
                                correction.teacher_note
                                  ? ` — ${correction.teacher_note}`
                                  : ''
                              }${correction.is_resolved ? ' (تم الإتقان)' : ''}`
                            : interactiveMode === 'teacher'
                              ? 'انقر لتحديد الكلمة'
                              : undefined
                        }
                        className={`inline-block px-1 rounded-md transition ${
                          interactiveMode === 'teacher' || correction
                            ? 'cursor-pointer hover:bg-cream-200/80'
                            : ''
                        }`}
                      >
                        {word}
                      </span>{' '}
                    </span>
                  );
                })}
                <span className="inline-flex items-center justify-center w-7 h-7 mx-1 rounded-full border border-gold-500 text-xs font-sans font-extrabold text-emerald-950 bg-cream-100 align-middle">
                  {ayahObj.ayah}
                </span>{' '}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
