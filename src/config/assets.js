import warshToKufiMap from '../data/warsh_to_kufi_ayah.json';

function resolveAudioBaseUrl(raw, fallback) {
  const cleaned = String(raw || fallback || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\/+$/, '');
  // إذا وضع المستخدم رابط API البحثي عن طريق الخطأ بدل مجلد الملفات الصوتية، نتحول تلقائياً لخادم أحمد ديبان برواية ورش
  if (cleaned.includes('api.mp3quran.net') && cleaned.includes('ahmd-dyb')) {
    return 'https://cdn.mp3quran.net/audio/ahmad-deeban/r7';
  }
  if (cleaned.includes('api.mp3quran.net')) {
    return fallback;
  }
  return cleaned || fallback;
}

export const AUDIO_BASE_URL = resolveAudioBaseUrl(
  import.meta.env.VITE_AUDIO_BASE_URL,
  '/audios'
);

export const MUSHAF_PDF_URL = resolveAudioBaseUrl(
  import.meta.env.VITE_MUSHAF_PDF_URL,
  '/books/المدينة.pdf'
);

// قراء السور الكاملة برواية ورش عن نافع (خوادم موثقة 100%)
export const WARSH_SURAH_RECITERS = [
  {
    id: 'env_default',
    label: 'الخادم الافتراضي / أحمد ديبان (ورش - طريق الأزرق)',
    baseUrl: AUDIO_BASE_URL
  },
  {
    id: 'kazabri',
    label: 'الشيخ عمر القزابري (ورش عن نافع)',
    baseUrl: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1'
  },
  {
    id: 'husary_full',
    label: 'الشيخ محمود خليل الحصري (ورش عن نافع)',
    baseUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3'
  },
  {
    id: 'kouchi',
    label: 'الشيخ العيون الكوشي (ورش عن نافع)',
    baseUrl: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1'
  },
  {
    id: 'deeban',
    label: 'الشيخ أحمد ديبان (ورش عن نافع من طريق الأزرق)',
    baseUrl: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r7'
  }
];

// قراء الآيات المفصلة برواية ورش عن نافع (EveryAyah المتاح فعلياً)
export const WARSH_AYAH_RECITERS = [
  {
    id: 'abdulbasit',
    label: 'الشيخ عبد الباسط عبد الصمد (ورش - ترقيم مدني)',
    folder: 'warsh_Abdul_Basit_128kbps',
    numbering: 'warsh' // يستخدم الترقيم المدني المطابق لـ warsh_quran.json مباشرة (6214 آية)
  },
  {
    id: 'aldosary',
    label: 'الشيخ إبراهيم الدوسري (ورش عن نافع)',
    folder: 'warsh_ibrahim_aldosary_128kbps',
    numbering: 'kufi' // يستخدم ترقيم 6236 آية ويُحوَّل تلقائياً عبر warsh_to_kufi_ayah.json
  },
  {
    id: 'aljazaery',
    label: 'الشيخ ياسين الجزائري (ورش عن نافع)',
    folder: 'warsh_yassin_al_jazaery_64kbps',
    numbering: 'kufi'
  }
];

export function formatSurahCode(surahNumber) {
  return String(surahNumber).padStart(3, '0');
}

export function formatAyahCode(ayahNumber) {
  return String(ayahNumber).padStart(3, '0');
}

export function getSurahAudioUrl(surahNumber, surahReciterId = 'env_default') {
  const reciter =
    WARSH_SURAH_RECITERS.find((r) => r.id === surahReciterId) ||
    WARSH_SURAH_RECITERS[0];
  return `${reciter.baseUrl}/${formatSurahCode(surahNumber)}.mp3`;
}

export function getAyahAudioUrl(reciterId, surahNumber, ayahNumber) {
  const reciter =
    WARSH_AYAH_RECITERS.find((r) => r.id === reciterId) ||
    WARSH_AYAH_RECITERS[0];
  const sNum = Number(surahNumber);
  const aNum = Number(ayahNumber);

  let serverAyah = aNum;
  if (reciter.numbering === 'kufi') {
    const mapped = warshToKufiMap[String(sNum)]?.[String(aNum)];
    if (mapped) {
      serverAyah = mapped;
    }
  }

  return `https://everyayah.com/data/warsh/${reciter.folder}/${formatSurahCode(sNum)}${formatAyahCode(serverAyah)}.mp3`;
}
