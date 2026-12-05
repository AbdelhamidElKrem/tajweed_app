import warshQuran from '../data/warsh_quran.json';

export function getAllSurahs() {
  return warshQuran.surahs;
}

export function getSurahByNumber(surahNumber) {
  return (
    warshQuran.surahs.find((s) => s.number === Number(surahNumber)) ||
    warshQuran.surahs[0]
  );
}

export function getAyahWords(ayahText) {
  if (!ayahText) return [];
  return ayahText.trim().split(/\s+/);
}

export function getAyahsInRange(surahNumber, fromAyah, toAyah) {
  const surah = getSurahByNumber(surahNumber);
  const start = Math.max(1, Number(fromAyah) || 1);
  const end = Math.min(surah.ayahs.length, Number(toAyah) || start);
  return surah.ayahs.filter((a) => a.ayah >= start && a.ayah <= end);
}

export function wordKey(ayahNum, wordIdx) {
  return `${ayahNum}:${wordIdx}`;
}

/**
 * إزالة علامات التشكيل والضبط للمساعدة في مطابقة الكلمات برمجياً عند تهيئة الدروس الجاهزة
 */
export function stripArabicMarks(text) {
  return (text || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .trim();
}

export function findWordIndexInAyah(surahNumber, ayahNumber, plainSubstr) {
  const surah = getSurahByNumber(surahNumber);
  const ayahObj = surah.ayahs.find((a) => a.ayah === Number(ayahNumber));
  if (!ayahObj) return 0;

  const words = getAyahWords(ayahObj.text);
  const needle = stripArabicMarks(plainSubstr);
  const idx = words.findIndex((w) => stripArabicMarks(w).includes(needle));
  return idx >= 0 ? idx : 0;
}
