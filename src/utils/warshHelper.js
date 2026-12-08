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

export function isAyahNumberToken(token) {
  return /^[٠-٩]+$/.test((token || '').trim());
}

/**
 * تجميع كل كلمة مع رقم الآية الذي يليها مباشرةً لمنع نزول الرقم منفرداً في سطر جديد
 * مع الحفاظ التام على الفهرس الأصلي للكلمة (wordIndex) دون أي إزاحة
 */
export function getAyahRenderTokens(ayahText) {
  const words = getAyahWords(ayahText);
  const items = [];
  for (let i = 0; i < words.length; i++) {
    const token = words[i];
    if (isAyahNumberToken(token)) {
      items.push({
        wordIndex: i,
        word: null,
        trailingAyahNumber: token
      });
      continue;
    }

    const nextToken = words[i + 1];
    const hasTrailingNum = Boolean(nextToken && isAyahNumberToken(nextToken));
    items.push({
      wordIndex: i,
      word: token,
      trailingAyahNumber: hasTrailingNum ? nextToken : null
    });
    if (hasTrailingNum) {
      i += 1;
    }
  }
  return items;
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
 * إزالة علامات التشكيل والضبط للمساعدة في مطابقة الكلمات برمجياً عند تهيئة الدروس الجاهزة فقط
 */
export function stripArabicMarks(text) {
  return (text || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u0660-\u0669]/g, '')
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

export function getJozzStartPages() {
  return warshQuran.jozzStartPages || {};
}

export function getHizbStartPages() {
  const jozzStart = getJozzStartPages();
  const hizbMap = {};
  for (let h = 1; h <= 60; h++) {
    const jozz = Math.ceil(h / 2);
    const startP = jozzStart[String(jozz)] || 1;
    const nextJozzP = jozzStart[String(jozz + 1)] || 604;
    hizbMap[String(h)] =
      h % 2 === 1 ? startP : Math.floor((startP + nextJozzP) / 2);
  }
  return hizbMap;
}

/**
 * استخراج محتوى صفحة من مصحف المدينة القياسي (1 إلى 604) حصراً من warsh_quran.json بالترتيب المتسلسل الصحيح
 */
export function getMushafPageContent(pageNumber) {
  const targetPage = Math.max(1, Math.min(604, Number(pageNumber) || 1));
  const sections = [];
  let jozz = 1;

  for (const surah of warshQuran.surahs) {
    const pageAyahs = surah.ayahs.filter((a) => a.page === targetPage);
    if (pageAyahs.length > 0) {
      jozz = pageAyahs[0].jozz || jozz;
      sections.push({
        surahNumber: surah.number,
        surahName: surah.name,
        startsOnThisPage: pageAyahs[0].ayah === 1,
        ayahs: pageAyahs
      });
    }
  }

  return {
    page: targetPage,
    jozz,
    hizb: Math.min(60, jozz * 2 - 1),
    sections,
    primarySurahNumber: sections[0]?.surahNumber || 1,
    primarySurahName: sections[0]?.surahName || 'الفَاتِحة'
  };
}
