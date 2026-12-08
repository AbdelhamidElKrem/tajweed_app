import { normalizeSafeHttpUrl } from './meetHelper';

export const DEFAULT_HALQA_SETTINGS = {
  enable_tadabbur_corner: false,
  session_duration_minutes: 60,
  opening_minutes: 5,
  closing_minutes: 5
};

export const WEEKLY_DAY_OPTIONS = [
  { code: 'SU', jsDay: 0, label: 'الأحد' },
  { code: 'MO', jsDay: 1, label: 'الإثنين' },
  { code: 'TU', jsDay: 2, label: 'الثلاثاء' },
  { code: 'WE', jsDay: 3, label: 'الأربعاء' },
  { code: 'TH', jsDay: 4, label: 'الخميس' },
  { code: 'FR', jsDay: 5, label: 'الجمعة' },
  { code: 'SA', jsDay: 6, label: 'السبت' }
];

export function normalizeHalqaSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    enable_tadabbur_corner: Boolean(s.enable_tadabbur_corner),
    session_duration_minutes: Math.max(
      10,
      Math.min(240, Number(s.session_duration_minutes) || 60)
    ),
    opening_minutes: Math.max(
      1,
      Math.min(30, Number(s.opening_minutes) || 5)
    ),
    closing_minutes: Math.max(
      1,
      Math.min(30, Number(s.closing_minutes) || 5)
    )
  };
}

export function formatCountdown(totalSec) {
  const safe = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeSecondsUntilClockTime(hhmm, now = new Date()) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!match) return { error: 'صيغة الوقت غير صالحة (HH:MM)' };

  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return { error: 'يرجى إدخال ساعة صحيحة' };
  }

  const target = new Date(now.getTime());
  target.setHours(hh, mm, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }

  const diffSec = Math.max(60, Math.round((target.getTime() - now.getTime()) / 1000));
  return { totalSeconds: Math.min(diffSec, 4 * 3600) };
}

export function computeSessionPhase({
  totalSeconds = 3600,
  remainingSeconds = 3600,
  hasStarted = false,
  openingMinutes = 5,
  closingMinutes = 5
}) {
  if (hasStarted && remainingSeconds <= 0) {
    return {
      phase: 'ended',
      label: 'انتهى وقت الحصة',
      badgeClass: 'bg-cream-200 text-emerald-950 border-gold-500'
    };
  }

  const elapsed = Math.max(0, totalSeconds - remainingSeconds);
  const openSec = openingMinutes * 60;
  const closeSec = closingMinutes * 60;

  if (remainingSeconds <= closeSec && (hasStarted || elapsed > 0 || totalSeconds <= closeSec)) {
    return {
      phase: 'closing',
      label: 'وقت آية استوقفتني',
      badgeClass: 'bg-amber-400/95 text-emerald-950 border-gold-300 animate-pulse'
    };
  }

  if (elapsed < openSec) {
    return {
      phase: 'opening',
      label: 'وقفة البداية',
      badgeClass: 'bg-emerald-700/90 text-white border-emerald-400'
    };
  }

  return {
    phase: 'main',
    label: 'الدرس والتلاوة',
    badgeClass: 'bg-cream-100 text-emerald-950 border-gold-400/60'
  };
}

function resolveNextSessionDate({ scheduleDay, scheduleTime, scheduleText }) {
  const now = new Date();
  let jsDay = WEEKLY_DAY_OPTIONS.find(
    (d) => d.code === scheduleDay || d.label === scheduleDay
  )?.jsDay;

  if (jsDay === undefined && scheduleText) {
    const matched = WEEKLY_DAY_OPTIONS.find((d) =>
      String(scheduleText).includes(d.label)
    );
    if (matched) jsDay = matched.jsDay;
  }

  let hh = 20;
  let mm = 0;
  const timeMatch = /(\d{1,2}):(\d{2})/.exec(
    String(scheduleTime || scheduleText || '')
  );
  if (timeMatch) {
    hh = Math.min(23, Math.max(0, Number(timeMatch[1])));
    mm = Math.min(59, Math.max(0, Number(timeMatch[2])));
  }

  const start = new Date(now.getTime());
  start.setSeconds(0, 0);
  start.setHours(hh, mm, 0, 0);

  if (jsDay !== undefined) {
    let deltaDays = (jsDay - start.getDay() + 7) % 7;
    if (deltaDays === 0 && start.getTime() <= now.getTime()) {
      deltaDays = 7;
    }
    start.setDate(start.getDate() + deltaDays);
  } else if (start.getTime() <= now.getTime()) {
    start.setDate(start.getDate() + 1);
  }

  return start;
}

function toUtcCalendarStamp(date) {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

export function buildGoogleCalendarUrl({
  halqaName = 'حصة التجويد',
  scheduleDay = '',
  scheduleTime = '',
  scheduleText = '',
  meetUrl = '',
  nextHomework = '',
  durationMinutes = 60
}) {
  const start = resolveNextSessionDate({ scheduleDay, scheduleTime, scheduleText });
  const end = new Date(start.getTime() + (Number(durationMinutes) || 60) * 60000);
  const safeMeet = normalizeSafeHttpUrl(meetUrl);

  const dayOpt = WEEKLY_DAY_OPTIONS.find((d) => d.jsDay === start.getDay());
  const detailsParts = [
    `حلقة: ${halqaName}`,
    scheduleText ? `الموعد: ${scheduleText}` : '',
    safeMeet ? `رابط Google Meet: ${safeMeet}` : '',
    nextHomework ? `واجب التحضير: ${nextHomework}` : ''
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `حصة التجويد — ${halqaName}`,
    dates: `${toUtcCalendarStamp(start)}/${toUtcCalendarStamp(end)}`,
    details: detailsParts.join('\n'),
    location: safeMeet || 'Google Meet'
  });

  if (dayOpt) {
    params.set('recur', `RRULE:FREQ=WEEKLY;BYDAY=${dayOpt.code}`);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildIcsContent({
  halqaName = 'حصة التجويد',
  scheduleDay = '',
  scheduleTime = '',
  scheduleText = '',
  meetUrl = '',
  nextHomework = '',
  durationMinutes = 60
}) {
  const start = resolveNextSessionDate({ scheduleDay, scheduleTime, scheduleText });
  const end = new Date(start.getTime() + (Number(durationMinutes) || 60) * 60000);
  const safeMeet = normalizeSafeHttpUrl(meetUrl);
  const dayOpt = WEEKLY_DAY_OPTIONS.find((d) => d.jsDay === start.getDay());

  const desc = [
    `حلقة: ${halqaName}`,
    scheduleText ? `الموعد: ${scheduleText}` : '',
    safeMeet ? `رابط Google Meet: ${safeMeet}` : '',
    nextHomework ? `واجب التحضير: ${nextHomework}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tajweed Warsh Platform//AR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:tajweed-${start.getTime()}@tajweed-warsh.app`,
    `DTSTAMP:${toUtcCalendarStamp(new Date())}`,
    `DTSTART:${toUtcCalendarStamp(start)}`,
    `DTEND:${toUtcCalendarStamp(end)}`,
    dayOpt ? `RRULE:FREQ=WEEKLY;BYDAY=${dayOpt.code}` : '',
    `SUMMARY:${escapeIcsText(`حصة التجويد — ${halqaName}`)}`,
    `LOCATION:${escapeIcsText(safeMeet || 'Google Meet')}`,
    `DESCRIPTION:${escapeIcsText(desc)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`تذكير: تبدأ حصة ${halqaName} بعد ١٥ دقيقة`)}`,
    'TRIGGER:-PT15M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean);

  return lines.join('\r\n');
}

export function downloadHalqaIcsFile(opts) {
  const ics = buildIcsContent(opts);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(opts.halqaName || 'tajweed-session').replace(/\s+/g, '_')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildHalqaWhatsappReminderText({
  halqaName = '',
  scheduleText = '',
  meetUrl = '',
  nextHomework = '',
  enableTadabbur = false
}) {
  const safeMeet = normalizeSafeHttpUrl(meetUrl);
  const lines = [
    `السلام عليكم ورحمة الله وبركاته 🌿`,
    `تذكير بموعد حصة *${halqaName || 'التجويد'}* برواية ورش عن نافع:`
  ];

  if (scheduleText) lines.push(`🗓️ *الموعد:* ${scheduleText}`);
  if (safeMeet) lines.push(`🎥 *رابط Google Meet:* ${safeMeet}`);
  if (nextHomework) lines.push(`📖 *واجب التحضير:* ${nextHomework}`);
  if (enableTadabbur) {
    lines.push(
      `✨ لا تنسَ إدخال مشاركتك في ركن *«آية استوقفتني»* في المنصة قبل الحصة لنختم بها مجلسنا.`
    );
  }
  lines.push('نسأل الله لنا ولكم التوفيق والسداد.');

  return lines.join('\n');
}
