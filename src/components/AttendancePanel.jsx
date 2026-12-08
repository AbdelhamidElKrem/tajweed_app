import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCheck,
  ClipboardCheck,
  History,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useClassroomRoster } from '../hooks/useClassroomRoster';
import { supabase } from '../lib/supabase';
import { sendStudentMessage } from '../utils/messageHelper';
import SendMessagePopover from './SendMessagePopover';
import {
  ATTENDANCE_STATUSES,
  computeStudentAttendanceStats,
  formatArabicSessionDate,
  formatAttendanceError,
  getTodayIsoDate
} from '../utils/attendanceHelper';

export default function AttendancePanel({ initialTarget = null }) {
  const { user } = useAuth();
  const { halqat, students, reloadRoster } = useClassroomRoster(true);

  const [selectedHalqaId, setSelectedHalqaId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [attendanceBySession, setAttendanceBySession] = useState({});

  const [editingSessionId, setEditingSessionId] = useState(null);
  const [sessionDate, setSessionDate] = useState(() => getTodayIsoDate());
  const [sessionTitle, setSessionTitle] = useState('');
  const lastAppliedTargetRef = useRef(null);

  // خريطة حالة كل طالب في الحصة الحالية: { [studentId]: { status, note } }
  const [draftMap, setDraftMap] = useState({});

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [messagingStudent, setMessagingStudent] = useState(null);

  // ضبط الفوج الافتراضي أو القادم من لوحة التحليلات
  useEffect(() => {
    if (initialTarget?.halqaId) {
      setSelectedHalqaId(initialTarget.halqaId);
      return;
    }
    if (!selectedHalqaId && halqat.length > 0) {
      setSelectedHalqaId(halqat[0].id);
    }
  }, [halqat, selectedHalqaId, initialTarget?.halqaId]);

  const halqaStudents = useMemo(() => {
    if (!selectedHalqaId) return [];
    return students.filter((s) => s.halqa_id === selectedHalqaId);
  }, [students, selectedHalqaId]);

  const loadHalqaSessions = useCallback(async () => {
    if (!supabase || !selectedHalqaId) return;
    setLoading(true);
    setErrorMsg('');

    const { data: sessionRows, error: sErr } = await supabase
      .from('halqa_sessions')
      .select('*')
      .eq('halqa_id', selectedHalqaId)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (sErr) {
      setLoading(false);
      setErrorMsg(formatAttendanceError(sErr));
      return;
    }

    const list = sessionRows || [];
    setSessions(list);

    if (list.length === 0) {
      setAttendanceBySession({});
      setLoading(false);
      return;
    }

    const sessionIds = list.map((s) => s.id);
    const { data: attRows, error: aErr } = await supabase
      .from('session_attendance')
      .select('*')
      .in('session_id', sessionIds);

    setLoading(false);
    if (aErr) {
      setErrorMsg(formatAttendanceError(aErr));
      return;
    }

    const grouped = {};
    (attRows || []).forEach((row) => {
      if (!grouped[row.session_id]) grouped[row.session_id] = [];
      grouped[row.session_id].push(row);
    });
    setAttendanceBySession(grouped);
  }, [selectedHalqaId]);

  useEffect(() => {
    loadHalqaSessions();
  }, [loadHalqaSessions]);

  // إحصاء المواظبة التراكمي لكل طالب داخل الفوج المحدد للتنبيه السريع
  const cumulativeStatsByStudent = useMemo(() => {
    const byStudent = {};
    Object.values(attendanceBySession)
      .flat()
      .forEach((row) => {
        if (!byStudent[row.student_id]) byStudent[row.student_id] = [];
        byStudent[row.student_id].push(row);
      });

    const result = {};
    halqaStudents.forEach((st) => {
      result[st.id] = computeStudentAttendanceStats(byStudent[st.id] || []);
    });
    return result;
  }, [attendanceBySession, halqaStudents]);

  // تهيئة ورقة تحضير جديدة افتراضياً بكل الطلاب كـ «حاضر»
  const buildDefaultDraft = useCallback(
    (studentList) => {
      const next = {};
      studentList.forEach((st) => {
        next[st.id] = { status: 'present', note: '' };
      });
      return next;
    },
    []
  );

  // تهيئة ورقة تحضير جديدة افتراضياً بكل الطلاب كـ «حاضر»، أو فتح حصة مطلوبة من التحليلات لمرة واحدة
  useEffect(() => {
    if (
      initialTarget?.sessionId &&
      initialTarget?.ts !== lastAppliedTargetRef.current &&
      sessions.length > 0
    ) {
      const found = sessions.find((s) => s.id === initialTarget.sessionId);
      if (found) {
        lastAppliedTargetRef.current = initialTarget.ts;
        loadSessionIntoEditor(found);
        return;
      }
    }

    if (!editingSessionId) {
      setDraftMap(buildDefaultDraft(halqaStudents));
    }
  }, [
    selectedHalqaId,
    halqaStudents,
    sessions,
    editingSessionId,
    buildDefaultDraft,
    initialTarget?.sessionId,
    initialTarget?.ts
  ]);

  function startNewSession() {
    setEditingSessionId(null);
    setSessionDate(getTodayIsoDate());
    setSessionTitle('');
    setDraftMap(buildDefaultDraft(halqaStudents));
    setStatusMsg('');
  }

  function loadSessionIntoEditor(sess) {
    setEditingSessionId(sess.id);
    setSessionDate(sess.session_date || getTodayIsoDate());
    setSessionTitle(sess.title || '');

    const existingRows = attendanceBySession[sess.id] || [];
    const next = buildDefaultDraft(halqaStudents);
    existingRows.forEach((row) => {
      next[row.student_id] = {
        status: row.status || 'present',
        note: row.note || ''
      };
    });
    setDraftMap(next);
    setStatusMsg('');
  }

  function markAllPresent() {
    setDraftMap((prev) => {
      const next = { ...prev };
      halqaStudents.forEach((st) => {
        next[st.id] = { status: 'present', note: '' };
      });
      return next;
    });
    setStatusMsg('تم تحديد جميع طلاب الفوج كـ «حاضرين» — يمكنك الآن تعديل الغائبين أو المتأخرين فقط.');
  }

  function setStudentStatus(studentId, status) {
    setDraftMap((prev) => ({
      ...prev,
      [studentId]: {
        status,
        note: status === 'present' ? '' : prev[studentId]?.note || ''
      }
    }));
  }

  function setStudentNote(studentId, note) {
    setDraftMap((prev) => ({
      ...prev,
      [studentId]: {
        status: prev[studentId]?.status || 'present',
        note
      }
    }));
  }

  const liveCounts = useMemo(() => {
    const counts = { present: 0, late: 0, excused: 0, absent: 0 };
    halqaStudents.forEach((st) => {
      const stStatus = draftMap[st.id]?.status || 'present';
      if (counts[stStatus] !== undefined) counts[stStatus]++;
    });
    return counts;
  }, [halqaStudents, draftMap]);

  async function handleSaveSession() {
    if (!supabase || !user || !selectedHalqaId || halqaStudents.length === 0) {
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');

    const cleanTitle =
      (sessionTitle || '').trim() ||
      `حصة ${formatArabicSessionDate(sessionDate)}`;

    let targetSessionId = editingSessionId;

    if (targetSessionId) {
      const { error: upErr } = await supabase
        .from('halqa_sessions')
        .update({
          title: cleanTitle,
          session_date: sessionDate
        })
        .eq('id', targetSessionId);

      if (upErr) {
        setSaving(false);
        setErrorMsg(formatAttendanceError(upErr));
        return;
      }
    } else {
      const { data: inserted, error: insErr } = await supabase
        .from('halqa_sessions')
        .insert({
          halqa_id: selectedHalqaId,
          teacher_id: user.id,
          title: cleanTitle,
          session_date: sessionDate
        })
        .select()
        .single();

      if (insErr) {
        setSaving(false);
        setErrorMsg(formatAttendanceError(insErr));
        return;
      }
      targetSessionId = inserted.id;
      setEditingSessionId(inserted.id);
    }

    const attendanceRows = halqaStudents.map((st) => {
      const entry = draftMap[st.id] || { status: 'present', note: '' };
      return {
        session_id: targetSessionId,
        student_id: st.id,
        status: entry.status || 'present',
        note: (entry.note || '').trim()
      };
    });

    const { error: attErr } = await supabase
      .from('session_attendance')
      .upsert(attendanceRows, { onConflict: 'session_id,student_id' });

    if (attErr) {
      setSaving(false);
      setErrorMsg(formatAttendanceError(attErr));
      return;
    }

    // توليد إنذار تلقائي عند غياب الطالب بدون عذر للمرة الثانية أو الثالثة فأكثر
    let autoWarnedCount = 0;
    const newlyMarkedAbsentIds = attendanceRows
      .filter((r) => r.status === 'absent')
      .map((r) => r.student_id);

    if (newlyMarkedAbsentIds.length > 0) {
      const [
        { data: allAbsentRows },
        { data: recentAutoRows, error: msgCheckErr }
      ] = await Promise.all([
        supabase
          .from('session_attendance')
          .select('student_id')
          .in('student_id', newlyMarkedAbsentIds)
          .eq('status', 'absent'),
        supabase
          .from('student_messages')
          .select('student_id, body, created_at')
          .in('student_id', newlyMarkedAbsentIds)
          .eq('is_auto', true)
          .eq('type', 'warning')
          .order('created_at', { ascending: false })
      ]);

      if (!msgCheckErr && allAbsentRows) {
        const countByStudent = {};
        allAbsentRows.forEach((row) => {
          countByStudent[row.student_id] =
            (countByStudent[row.student_id] || 0) + 1;
        });

        for (const sid of newlyMarkedAbsentIds) {
          const totalAbsent = countByStudent[sid] || 0;
          if (totalAbsent < 2) continue;

          const msgBody =
            totalAbsent === 2
              ? 'تنبيه غياب تلقائي: تم تسجيل غيابك بدون عذر للمرة الثانية (إجمالي الغياب بدون عذر: 2 حصص). يرجى الحرص على الحضور أو إعلام الأستاذ بعذرك.'
              : `إنذار غياب متكرر تلقائي: بلغ عدد غياباتك بدون عذر (${totalAbsent} حصص). نرجو الالتزام الفوري بالحضور أو التواصل مع أستاذ الحلقة لتفادي تجميد الحساب.`;

          const alreadySentForCount = (recentAutoRows || []).some(
            (m) =>
              m.student_id === sid &&
              (totalAbsent === 2
                ? (m.body || '').includes('إجمالي الغياب بدون عذر: 2 حصص')
                : (m.body || '').includes(`(${totalAbsent} حصص)`))
          );

          if (!alreadySentForCount) {
            const res = await sendStudentMessage({
              teacherId: user.id,
              studentId: sid,
              type: 'warning',
              title: 'إنذار تلقائي بالغياب عن الحلقة',
              body: msgBody,
              isAuto: true
            });
            if (res?.data) autoWarnedCount++;
          }
        }
      }
    }

    setSaving(false);
    const baseMsg = editingSessionId
      ? 'تم تحديث سجل الحصة وحفظ الأعذار والملاحظات بنجاح.'
      : 'تم حفظ سجل الحضور والغياب للحصة بنجاح!';
    setStatusMsg(
      autoWarnedCount > 0
        ? `${baseMsg} (+ إرسال إنذار تلقائي لـ ${autoWarnedCount} طالب)`
        : baseMsg
    );
    await loadHalqaSessions();
  }

  async function handleDeleteSession(sess) {
    if (!supabase) return;
    const confirmed = window.confirm(
      `هل تريد حذف سجل حصة «${sess.title}» (${sess.session_date})؟`
    );
    if (!confirmed) return;

    const { error } = await supabase
      .from('halqa_sessions')
      .delete()
      .eq('id', sess.id);

    if (error) {
      setErrorMsg(formatAttendanceError(error));
      return;
    }

    if (editingSessionId === sess.id) {
      startNewSession();
    }
    setStatusMsg('تم حذف سجل الحصة.');
    await loadHalqaSessions();
  }

  return (
    <div className="space-y-5">
      {/* شريط إعدادات الحصة واختيار الفوج والتاريخ */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-800" />
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
                ورقة التحضير السريعة للأستاذ (حصة Google Meet)
              </h3>
              <p className="text-[11px] text-gray-500">
                اختر الفوج وتاريخ اليوم، ثم علّم الغائبين أو المتأخرين بضغطة واحدة دون الحاجة لدخول الطلاب للمنصة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                reloadRoster();
                loadHalqaSessions();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 text-xs font-bold border border-cream-300 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>

            {editingSessionId && (
              <button
                type="button"
                onClick={startNewSession}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 text-xs font-extrabold shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>تحضير حصة جديدة</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
          <div className="sm:col-span-4">
            <label className="block font-bold text-gray-700 mb-1">
              الفوج / الحلقة
            </label>
            <div className="relative flex items-center">
              <Users className="w-4 h-4 text-emerald-800 absolute right-3 pointer-events-none" />
              <select
                value={selectedHalqaId}
                onChange={(e) => {
                  setEditingSessionId(null);
                  setSelectedHalqaId(e.target.value);
                  setStatusMsg('');
                }}
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-cream-300 bg-cream-50/70 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
              >
                {halqat.length === 0 ? (
                  <option value="">لا توجد أفواج مسجلة</option>
                ) : (
                  halqat.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="block font-bold text-gray-700 mb-1">
              تاريخ الحصة
            </label>
            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-emerald-800 absolute right-3 pointer-events-none" />
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-cream-300 bg-cream-50/70 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          <div className="sm:col-span-5">
            <label className="block font-bold text-gray-700 mb-1">
              عنوان أو موضوع الحصة (اختياري)
            </label>
            <input
              type="text"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              placeholder="مثال: تصحيح سورة البينة • حصة السبت الصباحية"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/70 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
            />
          </div>
        </div>

        {(errorMsg || statusMsg) && (
          <div
            className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
              errorMsg
                ? 'bg-rose-50 border-rose-300 text-rose-800'
                : 'bg-emerald-50 border-emerald-300 text-emerald-950'
            }`}
          >
            {errorMsg || statusMsg}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ورقة تحضير طلاب الفوج */}
        <div className="lg:col-span-8 bg-white rounded-2xl border-2 border-emerald-800/25 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-emerald-950">
                {editingSessionId
                  ? `تعديل حصة سابقة (${formatArabicSessionDate(sessionDate)})`
                  : `قائمة طلاب الفوج (${halqaStudents.length})`}
              </span>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                  🟢 {liveCounts.present}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  🟡 {liveCounts.late}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900">
                  🔵 {liveCounts.excused}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-900">
                  🔴 {liveCounts.absent}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={markAllPresent}
                disabled={halqaStudents.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-extrabold transition disabled:opacity-40"
              >
                <CheckCheck className="w-4 h-4 text-emerald-700" />
                <span>تحضير الكل 🟢</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSession}
                disabled={saving || halqaStudents.length === 0 || !selectedHalqaId}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold shadow transition disabled:opacity-40"
              >
                <Save className="w-4 h-4 text-gold-400" />
                <span>
                  {saving
                    ? 'جارٍ الحفظ...'
                    : editingSessionId
                      ? 'تحديث سجل الحصة'
                      : 'حفظ سجل الحصة'}
                </span>
              </button>
            </div>
          </div>

          {halqaStudents.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-500 bg-cream-50 rounded-xl border border-cream-200">
              لا يوجد طلاب مرتبطون بهذا الفوج حالياً. يمكنك تعيين الطلاب للأفواج من تبويب «الحصة الحية والتصحيح» أو عبر جدول المستخدمين.
            </div>
          ) : (
            <div className="space-y-2.5">
              {halqaStudents.map((st, idx) => {
                const current = draftMap[st.id] || {
                  status: 'present',
                  note: ''
                };
                const pastStats = cumulativeStatsByStudent[st.id];
                const showNoteInput = current.status !== 'present';

                return (
                  <div
                    key={st.id}
                    className={`rounded-2xl border p-3 transition space-y-2 ${
                      current.status === 'absent'
                        ? 'bg-rose-50/40 border-rose-200'
                        : current.status === 'excused'
                          ? 'bg-sky-50/40 border-sky-200'
                          : current.status === 'late'
                            ? 'bg-amber-50/40 border-amber-200'
                            : 'bg-cream-50/60 border-cream-300'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-emerald-800 text-gold-300 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-emerald-950 truncate">
                          {st.full_name}
                        </span>

                        {pastStats?.needsAttention && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-extrabold"
                            title="تنبيه: غياب متكرر أو نسبة حضور أقل من 70%"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>
                              تنبيه غياب ({pastStats.attendanceRate ?? 0}%)
                            </span>
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => setMessagingStudent(st)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px] font-bold transition"
                          title="إرسال رسالة / تنبيه للطالب"
                        >
                          <MessageSquarePlus className="w-3 h-3" />
                          <span>رسالة / تنبيه</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {ATTENDANCE_STATUSES.map((stOpt) => {
                          const isActive = current.status === stOpt.value;
                          return (
                            <button
                              key={stOpt.value}
                              type="button"
                              onClick={() =>
                                setStudentStatus(st.id, stOpt.value)
                              }
                              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition flex items-center gap-1 ${
                                isActive ? stOpt.activeBtn : stOpt.idleBtn
                              }`}
                            >
                              <span>{stOpt.dot}</span>
                              <span>{stOpt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {showNoteInput && (
                      <div className="pt-1">
                        <input
                          type="text"
                          value={current.note}
                          onChange={(e) => setStudentNote(st.id, e.target.value)}
                          placeholder={
                            current.status === 'excused'
                              ? 'سبب العذر الاختياري (مثال: سفر، مرض، ظرف عائلي...)'
                              : 'ملاحظة قصيرة اختيارية...'
                          }
                          className={`w-full px-3 py-1.5 rounded-xl border text-xs bg-white focus:outline-none ${
                            current.status === 'excused'
                              ? 'border-sky-300 focus:border-sky-600'
                              : 'border-cream-300 focus:border-emerald-800'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {halqaStudents.length > 0 && (
            <div className="pt-2 border-t border-cream-200 flex justify-end">
              <button
                type="button"
                onClick={handleSaveSession}
                disabled={saving || !selectedHalqaId}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-extrabold shadow transition disabled:opacity-40"
              >
                <Save className="w-4 h-4 text-gold-400" />
                <span>
                  {saving
                    ? 'جارٍ الحفظ...'
                    : editingSessionId
                      ? 'تحديث سجل الحصة'
                      : 'حفظ سجل الحصة'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* سجل الحصص السابقة للفوج (للاستعراض أو التعديل اللاحق) */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-cream-200 pb-2.5">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-950">
              <History className="w-4 h-4 text-gold-600" />
              <span>الحصص السابقة ({sessions.length})</span>
            </div>
            <span className="text-[10px] font-bold text-gray-500">
              انقر لتعديل العذر
            </span>
          </div>

          {sessions.length === 0 ? (
            <p className="text-xs text-gray-500 bg-cream-50 p-3 rounded-xl">
              لم تُسجَّل أي حصة لهذا الفوج بعد. املأ الورقة المجاورة واضغط «حفظ سجل الحصة».
            </p>
          ) : (
            <div className="space-y-2 max-h-[62vh] overflow-y-auto">
              {sessions.map((sess) => {
                const rows = attendanceBySession[sess.id] || [];
                const stats = computeStudentAttendanceStats(rows);
                const isEditing = editingSessionId === sess.id;

                return (
                  <div
                    key={sess.id}
                    onClick={() => loadSessionIntoEditor(sess)}
                    className={`p-3 rounded-xl border cursor-pointer transition space-y-1.5 ${
                      isEditing
                        ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                        : 'bg-cream-50/70 border-cream-300 hover:bg-cream-100 text-emerald-950'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">
                          {sess.title}
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            isEditing ? 'text-emerald-100' : 'text-gray-500'
                          }`}
                        >
                          {formatArabicSessionDate(sess.session_date)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(sess);
                        }}
                        className={`p-1 rounded-lg shrink-0 ${
                          isEditing
                            ? 'text-rose-200 hover:text-white hover:bg-rose-900/40'
                            : 'text-gray-400 hover:text-rose-600 hover:bg-rose-50'
                        }`}
                        title="حذف الحصة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          isEditing
                            ? 'bg-emerald-950/60 text-gold-300'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        حضر {stats.attendedCount}/{stats.totalSessions}
                      </span>
                      {stats.lateCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded ${
                            isEditing
                              ? 'bg-amber-400/20 text-amber-200'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          تأخر {stats.lateCount}
                        </span>
                      )}
                      {stats.excusedCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded ${
                            isEditing
                              ? 'bg-sky-400/20 text-sky-200'
                              : 'bg-sky-100 text-sky-900'
                          }`}
                        >
                          بعذر {stats.excusedCount}
                        </span>
                      )}
                      {stats.absentCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded ${
                            isEditing
                              ? 'bg-rose-400/30 text-rose-100'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          غياب {stats.absentCount}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      <SendMessagePopover
        student={messagingStudent}
        isOpen={Boolean(messagingStudent)}
        onClose={() => setMessagingStudent(null)}
        defaultType={
          messagingStudent &&
          (draftMap[messagingStudent.id]?.status === 'absent' ||
            cumulativeStatsByStudent[messagingStudent.id]?.needsAttention)
            ? 'warning'
            : 'motivation'
        }
      />
    </div>
  );
}
