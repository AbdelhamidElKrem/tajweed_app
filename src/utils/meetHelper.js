/**
 * التحقق من أمان رابط Google Meet وتنسيقه بحيث يقبل http/https فقط.
 */
export function normalizeSafeHttpUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^meet\.google\.com\//i.test(trimmed)
      ? `https://${trimmed}`
      : '';
  if (!withScheme) return '';
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * بناء رابط واتساب آمن انطلاقاً من رقم الهاتف أو رابط wa.me المدخل من لوحة الأدمن.
 */
export function buildWhatsappHref(rawInput, defaultMessage = '') {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return '';

  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//i.test(trimmed)) {
    return normalizeSafeHttpUrl(trimmed);
  }

  let digits = trimmed.replace(/[^\d]/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (!digits || digits.length < 8) return '';

  const suffix = defaultMessage
    ? `?text=${encodeURIComponent(defaultMessage)}`
    : '';
  return `https://wa.me/${digits}${suffix}`;
}

/**
 * التحقق مما إذا كان تحضير الطالب مطابقاً للواجب الحالي للفوج.
 */
export function isHomeworkCompletedForCurrent(checkRow, nextHomework) {
  if (!checkRow) return false;
  const hw = String(nextHomework || '').trim();
  const snap = String(checkRow.homework_snapshot || '').trim();

  if (hw) {
    return snap === hw;
  }

  // عند عدم كتابة واجب نصي محدد، يُحتسب التحضير المسجّل في تاريخ اليوم
  if (!checkRow.completed_at) return false;
  const completedDay = String(checkRow.completed_at).slice(0, 10);
  const todayIso = new Date().toISOString().slice(0, 10);
  return snap === '' && completedDay === todayIso;
}
