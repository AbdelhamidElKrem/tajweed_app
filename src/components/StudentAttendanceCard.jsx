import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  computeStudentAttendanceStats,
  formatArabicSessionDate,
  getAttendanceStatusMeta,
  isMissingAttendanceTableError
} from '../utils/attendanceHelper';

export default function StudentAttendanceCard() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [tableReady, setTableReady] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!supabase || !user) return;

    async function loadMyAttendance() {
      const { data, error } = await supabase
        .from('session_attendance')
        .select(
          'id, status, note, created_at, halqa_sessions(id, title, session_date)'
        )
        .eq('student_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        if (isMissingAttendanceTableError(error)) {
          setTableReady(false);
        }
        return;
      }

      if (data) {
        const sorted = [...data].sort((a, b) => {
          const da = a.halqa_sessions?.session_date || '';
          const db = b.halqa_sessions?.session_date || '';
          return db.localeCompare(da);
        });
        setRecords(sorted);
      }
    }

    loadMyAttendance();
  }, [user]);

  const stats = useMemo(
    () => computeStudentAttendanceStats(records),
    [records]
  );

  const missedOrLateRecords = useMemo(
    () => records.filter((r) => r.status !== 'present'),
    [records]
  );

  if (!tableReady || stats.totalSessions === 0) {
    return null;
  }

  const encouragementText = stats.needsAttention
    ? 'تنبيه تحفيزي: تكرر غيابك أو انخفضت نسبة مواظبتك عن 70%؛ احرص على حضور الحصص المباشرة، وإذا طرأ عذر فتواصل مع أستاذك لتسجيله.'
    : (stats.attendanceRate ?? 0) >= 90
      ? 'ما شاء الله! التزامك وحضورك المنتظم لحلقات القرآن الكريم نموذج يُقتدى به.'
      : 'مواظبة طيبة؛ استمر في المحافظة على حضور الحصص المباشرة والمراجعة الدورية.';

  return (
    <section
      className={`rounded-3xl border-2 p-4 sm:p-5 shadow-sm space-y-3 ${
        stats.needsAttention
          ? 'bg-rose-50/60 border-rose-300'
          : 'bg-white border-gold-400/50'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              stats.needsAttention
                ? 'bg-rose-100 text-rose-700'
                : 'bg-emerald-800 text-gold-400'
            }`}
          >
            {stats.needsAttention ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <CalendarCheck2 className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
                سجل المواظبة والحضور
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                  stats.needsAttention
                    ? 'bg-rose-700 text-white'
                    : 'bg-emerald-100 text-emerald-900'
                }`}
              >
                نسبة الحضور: {stats.attendanceRate}%
              </span>
            </div>
            <p className="text-xs text-gray-700 mt-0.5 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-gold-600 shrink-0" />
              <span>{encouragementText}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200">
            🟢 حضر {stats.presentCount} / {stats.totalSessions}
          </span>
          {stats.lateCount > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-200">
              🟡 تأخر {stats.lateCount}
            </span>
          )}
          {stats.excusedCount > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-sky-50 text-sky-900 border border-sky-200">
              🔵 بعذر {stats.excusedCount}
            </span>
          )}
          {stats.absentCount > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-rose-50 text-rose-900 border border-rose-200">
              🔴 غياب {stats.absentCount}
            </span>
          )}

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 border border-cream-300 transition"
          >
            <span>
              {missedOrLateRecords.length > 0
                ? `تاريخ الغياب والتأخر (${missedOrLateRecords.length})`
                : `تفاصيل السجل (${records.length})`}
            </span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pt-2 border-t border-cream-200 space-y-1.5 max-h-56 overflow-y-auto">
          {(missedOrLateRecords.length > 0 ? missedOrLateRecords : records).map(
            (rec) => {
              const meta = getAttendanceStatusMeta(rec.status);
              return (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-cream-50/80 border border-cream-200 rounded-xl px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-emerald-950">
                      {rec.halqa_sessions?.title || 'حصة تلاوة وتجويد'}
                    </span>
                    <span className="text-[11px] text-gray-500 mx-2">
                      • {formatArabicSessionDate(rec.halqa_sessions?.session_date)}
                    </span>
                    {rec.note && (
                      <span className="text-[11px] text-sky-800 bg-sky-50 px-2 py-0.5 rounded-lg border border-sky-200">
                        ملاحظة: {rec.note}
                      </span>
                    )}
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${meta.badgeClass}`}
                  >
                    {meta.dot} {meta.label}
                  </span>
                </div>
              );
            }
          )}
        </div>
      )}
    </section>
  );
}
