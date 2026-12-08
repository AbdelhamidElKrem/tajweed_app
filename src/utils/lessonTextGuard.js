import { stripArabicMarks } from './warshHelper';

const EXACT_LEGACY_PLACEHOLDERS = new Set([
  'اكتب نص القاعدة الذهبية المختصرة هنا...',
  'اكتب الشرح المفصل للقاعدة هنا (كل سطر يظهر كفقرة منظمة).',
  'مثال أو تنبيه تطبيقي أول',
  'مثال أو تنبيه تطبيقي ثانٍ',
  'السؤال أو المبدأ',
  'الشرح التفصيلي للقاعدة',
  'اكتب نص السؤال هنا...',
  'الخيار الأول',
  'الخيار الثاني',
  'الخيار الثالث',
  'اكتب شرح علامة الضبط أو الحكم هنا'
]);

/**
 * فحص النصوص التجريبية أو العشوائية غير المكتملة داخل حقول الدرس
 */
export function isIncompleteLessonText(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) return false;
  if (EXACT_LEGACY_PLACEHOLDERS.has(trimmed)) return true;
  if (/اكتب\s+شرح\s+علامة/.test(trimmed)) return true;
  if (/^(اكتب\s+نص|اكتب\s+الشرح)/.test(trimmed)) return true;
  if (/(?:شسي|ضشش|سيش|يبب)/.test(trimmed)) return true;
  if (/([\u0621-\u064Aa-zA-Z])\1{3,}/.test(trimmed)) return true;
  return false;
}

/**
 * اقتراح شرح علمي مناسب لبعض الشواهد المشهورة عند تنظيف نص تجريبي، أو تفريغ الحقل
 */
export function sanitizeOrSuggestAnnotationExplanation(item, surahNumber) {
  if (!isIncompleteLessonText(item?.explanation)) {
    return item?.explanation || '';
  }
  const plainTitle = stripArabicMarks(item?.title || '');
  if (Number(surahNumber) === 98) {
    if (plainTitle.includes('صحف')) {
      return 'صُحُفاً مُّطَهَّرَةً: إدغام التنوين في الميم بغنة كاملة بمقدار حركتين، وتفخيم الراء المفتوحة في «مُطَهَّرَةً».';
    }
    if (plainTitle.includes('رسول')) {
      return 'رَسُولٌ مِّنَ اللَّهِ: إدغام التنوين في الميم بغنة كاملة بمقدار حركتين، وتفخيم الراء لأنها مفتوحة.';
    }
    if (plainTitle.includes('كتب')) {
      return 'كُتُبٌ قَيِّمَةٌ: إخفاء حقيقي للتنوين عند القاف مع تفخيم الغنة بمقدار حركتين.';
    }
  }
  return '';
}

/**
 * حصر جميع النصوص التجريبية غير المكتملة في قوالب الدرس للتنبيه في المحرر
 */
export function countIncompleteBlockTexts(blocks = []) {
  let count = 0;
  for (const blk of blocks || []) {
    if (!blk) continue;
    if (isIncompleteLessonText(blk.golden_rule)) count++;
    if (isIncompleteLessonText(blk.explanation)) count++;
    if (isIncompleteLessonText(blk.question)) count++;
    for (const kp of blk.key_points || []) {
      if (isIncompleteLessonText(kp)) count++;
    }
    for (const opt of blk.options || []) {
      if (isIncompleteLessonText(opt)) count++;
    }
    for (const card of blk.cards || []) {
      if (isIncompleteLessonText(card?.front)) count++;
      if (isIncompleteLessonText(card?.back)) count++;
    }
    for (const tw of blk.target_words || []) {
      if (isIncompleteLessonText(tw?.explanation)) count++;
    }
    if (isIncompleteLessonText(blk.linguistic_def)) count++;
    if (isIncompleteLessonText(blk.technical_def)) count++;
    if (isIncompleteLessonText(blk.general_rule)) count++;
    if (isIncompleteLessonText(blk.exception_rule)) count++;
    if (isIncompleteLessonText(blk.correct_pronunciation)) count++;
    if (isIncompleteLessonText(blk.wrong_pronunciation)) count++;
    if (isIncompleteLessonText(blk.alert_note)) count++;
    for (const v of blk.verses || []) {
      if (isIncompleteLessonText(v?.sadr)) count++;
      if (isIncompleteLessonText(v?.ajuz)) count++;
    }
    for (const row of blk.rows || []) {
      for (const cell of row?.cells || []) {
        if (isIncompleteLessonText(cell)) count++;
      }
    }
    for (const pr of blk.principles || []) {
      if (isIncompleteLessonText(pr?.title)) count++;
      if (isIncompleteLessonText(pr?.summary)) count++;
      if (isIncompleteLessonText(pr?.details)) count++;
    }
  }
  return count;
}

/**
 * تنظيف القوالب من أي نص تجريبي قديم دفعة واحدة في مسودة الدرس
 */
export function cleanIncompleteBlockTexts(blocks = []) {
  return (blocks || []).map((blk) => {
    if (!blk) return blk;
    const next = { ...blk };
    if (isIncompleteLessonText(next.golden_rule)) next.golden_rule = '';
    if (isIncompleteLessonText(next.explanation)) next.explanation = '';
    if (isIncompleteLessonText(next.question)) next.question = '';
    if (Array.isArray(next.key_points)) {
      next.key_points = next.key_points.filter((kp) => !isIncompleteLessonText(kp));
    }
    if (Array.isArray(next.options)) {
      next.options = next.options.map((opt) =>
        isIncompleteLessonText(opt) ? '' : opt
      );
    }
    if (Array.isArray(next.cards)) {
      next.cards = next.cards.map((c) => ({
        ...c,
        front: isIncompleteLessonText(c?.front) ? '' : c?.front || '',
        back: isIncompleteLessonText(c?.back) ? '' : c?.back || ''
      }));
    }
    if (Array.isArray(next.target_words)) {
      next.target_words = next.target_words.map((tw) => ({
        ...tw,
        explanation: sanitizeOrSuggestAnnotationExplanation(tw, blk.surah_number)
      }));
    }
    for (const field of [
      'linguistic_def',
      'technical_def',
      'general_rule',
      'exception_rule',
      'correct_pronunciation',
      'wrong_pronunciation',
      'alert_note'
    ]) {
      if (isIncompleteLessonText(next[field])) next[field] = '';
    }
    if (Array.isArray(next.verses)) {
      next.verses = next.verses.map((v) => ({
        ...v,
        sadr: isIncompleteLessonText(v?.sadr) ? '' : v?.sadr || '',
        ajuz: isIncompleteLessonText(v?.ajuz) ? '' : v?.ajuz || ''
      }));
    }
    if (Array.isArray(next.rows)) {
      next.rows = next.rows.map((r) => ({
        ...r,
        cells: (r?.cells || []).map((cell) =>
          isIncompleteLessonText(cell) ? '' : cell
        )
      }));
    }
    if (Array.isArray(next.principles)) {
      next.principles = next.principles.map((pr) => ({
        ...pr,
        title: isIncompleteLessonText(pr?.title) ? '' : pr?.title || '',
        summary: isIncompleteLessonText(pr?.summary) ? '' : pr?.summary || '',
        details: isIncompleteLessonText(pr?.details) ? '' : pr?.details || ''
      }));
    }
    return next;
  });
}
