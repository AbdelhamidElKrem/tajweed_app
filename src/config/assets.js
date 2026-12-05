const rawAudioBase = import.meta.env.VITE_AUDIO_BASE_URL || '/audios';
export const AUDIO_BASE_URL = rawAudioBase.replace(/\/+$/, '');

export const MUSHAF_PDF_URL =
  import.meta.env.VITE_MUSHAF_PDF_URL || '/books/المدينة.pdf';

export function formatSurahCode(surahNumber) {
  return String(surahNumber).padStart(3, '0');
}

export function getSurahAudioUrl(surahNumber) {
  return `${AUDIO_BASE_URL}/${formatSurahCode(surahNumber)}.mp3`;
}
