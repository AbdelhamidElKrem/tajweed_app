export const ATTENDANCE_STATUSES = [
  {
    value: 'present',
    label: 'حاضر',
    dot: '🟢',
    activeBtn: 'bg-emerald-700 text-white border-emerald-700 shadow-sm',
    idleBtn: 'bg-white text-emerald-900 border-cream-300 hover:bg-emerald-50',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300'
  },
  {
    value: 'late',
    label: 'متأخر',
    dot: '🟡',
    activeBtn: 'bg-amber-500 text-emerald-950 border-amber-500 shadow-sm',
    idleBtn: 'bg-white text-amber-900 border-cream-300 hover:bg-amber-50',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300'
  },
  {
    value: 'excused',
    label: 'غائب بعذر',
    dot: '🔵',
    activeBtn: 'bg-sky-700 text-white border-sky-700 shadow-sm',
    idleBtn: 'bg-white text-sky-900 border-cream-300 hover:bg-sky-50',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300'
  },
  {
    value: 'absent',
    label: 'غائب بدون عذر',
    dot: '🔴',
    activeBtn: 'bg-rose-700 text-white border-rose-700 shadow-sm',
    idleBtn: 'bg-white text-rose-900 border-cream-300 hover:bg-rose-50',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300'
  }
];

export function getAttendanceStatusMeta(status) {
  return (
    ATTENDANCE_STATUSES.find((s) => s.value === status) || ATTENDANCE_STATUSES[0]
  );
}

/**
 * تاريخ اليوم المحلي بصيغة YYYY-MM-DD لاستخدامه افتراضياً في حقول التاريخ
 */
export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatArabicSessionDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = String(dateStr).split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('ar-MA', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

/**
 * حساب ملخص المواظبة التراكمي لطالب واحد انطلاقاً من صفوف session_attendance
 */
export function computeStudentAttendanceStats(records = []) {
  let presentCount = 0;
  let lateCount = 0;
  let excusedCount = 0;
  let absentCount = 0;

  for (const r of records) {
    switch (r?.status) {
      case 'present':
        presentCount++;
        break;
      case 'late':
        lateCount++;
        break;
      case 'excused':
        excusedCount++;
        break;
      case 'absent':
        absentCount++;
        break;
      default:
        break;
    }
  }

  const totalSessions = presentCount + lateCount + excusedCount + absentCount;
  const attendedCount = presentCount + lateCount;
  const attendanceRate =
    totalSessions > 0 ? Math.round((attendedCount / totalSessions) * 100) : null;

  const needsAttention =
    totalSessions > 0 &&
    (absentCount >= 3 || (attendanceRate !== null && attendanceRate < 70));

  return {
    totalSessions,
    presentCount,
    lateCount,
    excusedCount,
    absentCount,
    attendedCount,
    attendanceRate,
    needsAttention
  };
}

export function isMissingAttendanceTableError(err) {
  const msg = err?.message || '';
  return (
    (msg.includes('halqa_sessions') || msg.includes('session_attendance')) &&
    (msg.includes('does not exist') ||
      msg.includes('schema cache') ||
      err?.code === '42P01')
  );
}

export function formatAttendanceError(err) {
  if (isMissingAttendanceTableError(err)) {
    return 'جداول الحضور (halqa_sessions و session_attendance) غير مُنشأة في Supabase بعد؛ يرجى تنفيذ كود SQL الخاص بها.';
  }
  return err?.message || 'حدث خطأ أثناء حفظ سجل الحضور';
}
