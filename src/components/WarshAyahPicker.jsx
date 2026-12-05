import { useMemo } from 'react';
import { BookOpen, CheckSquare } from 'lucide-react';
import {
  getAllSurahs,
  getAyahWords,
  getAyahsInRange,
  getSurahByNumber
} from '../utils/warshHelper';

/**
 * منتقي الآيات والمواضع المعتمد (WarshAyahPicker)
 * يمنع كتابة الآيات يدوياً لضمان قدسية النص وضبط رواية ورش عن نافع
 */
export default function WarshAyahPicker({
  surahNumber = 1,
  fromAyah = 1,
  toAyah = 7,
  onRangeChange,
  onWordClick,
  isWordSelected,
  getWordBadgeColor,
  helperText = 'انقر على الكلمات في المعاينة أدناه لتعيينها'
}) {
  const surahs = useMemo(() => getAllSurahs(), []);
  const currentSurah = useMemo(
    () => getSurahByNumber(surahNumber),
    [surahNumber]
  );
  const maxAyah = currentSurah.ayahs.length;

  const ayahs = useMemo(
    () => getAyahsInRange(surahNumber, fromAyah, toAyah),
    [surahNumber, fromAyah, toAyah]
  );

  function handleSurahChange(newSurahNum) {
    const target = getSurahByNumber(newSurahNum);
    const defaultTo = Math.min(5, target.ayahs.length);
    onRangeChange({
      surahNumber: target.number,
      fromAyah: 1,
      toAyah: defaultTo
    });
  }

  function handleFromChange(val) {
    const nextFrom = Math.max(1, Math.min(maxAyah, Number(val) || 1));
    const nextTo = Math.max(nextFrom, Math.min(maxAyah, Number(toAyah) || nextFrom));
    onRangeChange({
      surahNumber: currentSurah.number,
      fromAyah: nextFrom,
      toAyah: nextTo
    });
  }

  function handleToChange(val) {
    const nextTo = Math.max(
      Number(fromAyah) || 1,
      Math.min(maxAyah, Number(val) || 1)
    );
    onRangeChange({
      surahNumber: currentSurah.number,
      fromAyah: Number(fromAyah) || 1,
      toAyah: nextTo
    });
  }

  function handleSelectFullSurah() {
    onRangeChange({
      surahNumber: currentSurah.number,
      fromAyah: 1,
      toAyah: maxAyah
    });
  }

  return (
    <div className="bg-cream-50 border-2 border-emerald-800/25 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-300 pb-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-950">
          <BookOpen className="w-4 h-4 text-emerald-800" />
          <span>منتقي الآيات المعتمد (رواية ورش عن نافع)</span>
        </div>

        <button
          type="button"
          onClick={handleSelectFullSurah}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-[11px] font-bold transition"
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span>تحديد السورة كاملة ({maxAyah} آية)</span>
        </button>
      </div>

      {/* ضوابط اختيار السورة والنطاق */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-xs">
        <div className="sm:col-span-6">
          <label className="block font-bold text-gray-700 mb-1">السورة</label>
          <select
            value={currentSurah.number}
            onChange={(e) => handleSurahChange(Number(e.target.value))}
            className="w-full bg-white border border-cream-300 rounded-xl px-3 py-2 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
          >
            {surahs.map((s) => (
              <option key={s.number} value={s.number}>
                {String(s.number).padStart(3, '0')} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <label className="block font-bold text-gray-700 mb-1">من الآية</label>
          <input
            type="number"
            min={1}
            max={maxAyah}
            value={fromAyah}
            onChange={(e) => handleFromChange(e.target.value)}
            className="w-full bg-white border border-cream-300 rounded-xl px-3 py-2 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="block font-bold text-gray-700 mb-1">إلى الآية</label>
          <input
            type="number"
            min={fromAyah}
            max={maxAyah}
            value={toAyah}
            onChange={(e) => handleToChange(e.target.value)}
            className="w-full bg-white border border-cream-300 rounded-xl px-3 py-2 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
          />
        </div>
      </div>

      {/* المعاينة الحية والتعيين بالنقر */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-gold-600">{helperText}</div>
        <div className="bg-white border border-cream-300 rounded-xl p-4 max-h-56 overflow-y-auto mushaf-text text-xl sm:text-2xl leading-[2.5] text-gray-900">
          {ayahs.map((ayahObj) => {
            const words = getAyahWords(ayahObj.text);
            return (
              <span key={ayahObj.ayah}>
                {words.map((word, wIdx) => {
                  const selected = isWordSelected
                    ? isWordSelected(ayahObj.ayah, wIdx)
                    : false;
                  const badgeColor = getWordBadgeColor
                    ? getWordBadgeColor(ayahObj.ayah, wIdx)
                    : null;

                  return (
                    <span key={`${ayahObj.ayah}-${wIdx}`}>
                      <button
                        type="button"
                        onClick={() =>
                          onWordClick && onWordClick(ayahObj.ayah, wIdx, word)
                        }
                        style={
                          badgeColor
                            ? {
                                backgroundColor: `${badgeColor}22`,
                                borderBottom: `3px solid ${badgeColor}`
                              }
                            : selected
                              ? {
                                  backgroundColor: 'rgba(6, 95, 70, 0.16)',
                                  outline: '2px solid #065F46'
                                }
                              : undefined
                        }
                        className="inline-block px-1.5 py-0.5 rounded-lg hover:bg-gold-400/20 transition cursor-pointer"
                      >
                        {word}
                      </button>{' '}
                    </span>
                  );
                })}
                <span className="inline-flex items-center justify-center w-6 h-6 mx-1 rounded-full border border-gold-500 text-[11px] font-sans font-extrabold text-emerald-950 bg-cream-100 align-middle">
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
