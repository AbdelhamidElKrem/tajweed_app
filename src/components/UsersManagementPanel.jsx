import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCheck,
  Clock,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Unlock,
  UserCheck,
  Users
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { computeStudentAttendanceStats } from '../utils/attendanceHelper';
import { formatArabicDateTime } from '../utils/messageHelper';
import SendMessagePopover from './SendMessagePopover';
import AdminPlatformSettingsCard from './AdminPlatformSettingsCard';

export default function UsersManagementPanel() {
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const [halqat, setHalqat] = useState([]);
  const [students, setStudents] = useState([]);
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [messageRows, setMessageRows] = useState([]);

  const [selectedHalqaId, setSelectedHalqaId] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'student' | 'teacher' | 'pending'
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [supportsSuspension, setSupportsSuspension] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // نافذة إرسال رسالة لطالب محدد
  const [messagingStudent, setMessagingStudent] = useState(null);

  // نافذة التأكيد المزدوجة للحذف النهائي
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteStep, setDeleteStep] = useState(1);
  const [deleteConfirmedCheck, setDeleteConfirmedCheck] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadUsersData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setErrorMsg('');

    const rolesQuery = isAdmin ? ['student', 'teacher'] : ['student'];

    const [hRes, pRes, aRes, mRes] = await Promise.all([
      supabase.from('halqat').select('*').order('created_at', { ascending: true }),
      supabase
        .from('profiles')
        .select('id, full_name, role, halqa_id, is_suspended, created_at')
        .in('role', rolesQuery)
        .order('full_name', { ascending: true }),
      supabase.from('session_attendance').select('student_id, status'),
      supabase
        .from('student_messages')
        .select('id, student_id, type, body, is_read, read_at, created_at')
        .order('created_at', { ascending: false })
    ]);

    let finalStudents = pRes.data;
    if (
      pRes.error &&
      (pRes.error.code === '42703' ||
        pRes.error.message?.includes('is_suspended'))
    ) {
      setSupportsSuspension(false);
      const fallback = await supabase
        .from('profiles')
        .select('id, full_name, role, halqa_id, created_at')
        .in('role', rolesQuery)
        .order('full_name', { ascending: true });
      finalStudents = (fallback.data || []).map((s) => ({
        ...s,
        is_suspended: false
      }));
    } else if (!pRes.error) {
      setSupportsSuspension(true);
    }

    if (hRes.data) setHalqat(hRes.data);
    if (finalStudents) setStudents(finalStudents);
    if (aRes.data) setAttendanceRows(aRes.data);
    if (mRes.data) setMessageRows(mRes.data);

    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    loadUsersData();
  }, [loadUsersData]);

  const statsByStudent = useMemo(() => {
    const grouped = {};
    attendanceRows.forEach((r) => {
      if (!grouped[r.student_id]) grouped[r.student_id] = [];
      grouped[r.student_id].push(r);
    });
    const out = {};
    students.forEach((st) => {
      out[st.id] = computeStudentAttendanceStats(grouped[st.id] || []);
    });
    return out;
  }, [attendanceRows, students]);

  const latestMessageByStudent = useMemo(() => {
    const map = {};
    messageRows.forEach((m) => {
      if (!map[m.student_id]) {
        map[m.student_id] = { latest: m, total: 0, unread: 0 };
      }
      map[m.student_id].total++;
      if (!m.is_read) map[m.student_id].unread++;
    });
    return map;
  }, [messageRows]);

  const teachersList = useMemo(
    () => students.filter((u) => u.role === 'teacher'),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((st) => {
      if (roleFilter === 'student' && st.role !== 'student') return false;
      if (roleFilter === 'teacher' && st.role !== 'teacher') return false;
      if (roleFilter === 'pending' && (st.role !== 'student' || st.halqa_id)) {
        return false;
      }
      if (selectedHalqaId !== 'all' && st.halqa_id !== selectedHalqaId) {
        return false;
      }
      if (q && !(st.full_name || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [students, selectedHalqaId, roleFilter, searchQuery]);

  async function handleChangeUserRole(targetUser, nextRole) {
    if (!supabase || !isAdmin || !targetUser) return;
    setErrorMsg('');
    setStatusMsg('');

    const { error } = await supabase
      .from('profiles')
      .update({ role: nextRole })
      .eq('id', targetUser.id);

    if (error) {
      setErrorMsg(`تعذر تحديث الصلاحية: ${error.message}`);
      return;
    }

    setStudents((prev) =>
      prev.map((u) => (u.id === targetUser.id ? { ...u, role: nextRole } : u))
    );
    setStatusMsg(
      nextRole === 'teacher'
        ? `تمت ترقية «${targetUser.full_name}» إلى أستاذ (Teacher) بنجاح!`
        : `تم ضبط صلاحية «${targetUser.full_name}» كطالب.`
    );
  }

  async function handleAssignHalqaTeacher(halqaId, teacherId) {
    if (!supabase || !isAdmin) return;
    setErrorMsg('');
    setStatusMsg('');

    const { error } = await supabase
      .from('halqat')
      .update({ teacher_id: teacherId || null })
      .eq('id', halqaId);

    if (error) {
      setErrorMsg(`تعذر إسناد الفوج للأستاذ: ${error.message}`);
      return;
    }

    setHalqat((prev) =>
      prev.map((h) =>
        h.id === halqaId ? { ...h, teacher_id: teacherId || null } : h
      )
    );
    setStatusMsg('تم تحديث أستاذ الفوج بنجاح.');
  }

  async function handleAssignHalqa(studentId, halqaId) {
    if (!supabase) return;
    setErrorMsg('');
    setStatusMsg('');

    const normalized = halqaId || null;
    const { error } = await supabase
      .from('profiles')
      .update({ halqa_id: normalized })
      .eq('id', studentId);

    if (error) {
      setErrorMsg(`تعذر تغيير الفوج: ${error.message}`);
      return;
    }

    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, halqa_id: normalized } : s))
    );
    setStatusMsg('تم تحديث فوج الطالب بنجاح.');
  }

  async function handleToggleSuspend(student) {
    if (!supabase) return;
    setErrorMsg('');
    setStatusMsg('');

    if (!supportsSuspension) {
      setErrorMsg(
        'عمود is_suspended غير موجود في جدول profiles بعد؛ يرجى تنفيذ كود SQL الخاص به في Supabase.'
      );
      return;
    }

    const nextState = !Boolean(student.is_suspended);
    const { error } = await supabase
      .from('profiles')
      .update({ is_suspended: nextState })
      .eq('id', student.id);

    if (error) {
      setErrorMsg(`تعذر تحديث حالة الحساب: ${error.message}`);
      return;
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.id === student.id ? { ...s, is_suspended: nextState } : s
      )
    );
    setStatusMsg(
      nextState
        ? `تم إيقاف حساب «${student.full_name}» مؤقتاً مع حفظ كامل أرشيفه.`
        : `تمت إعادة تفعيل حساب «${student.full_name}» بنجاح!`
    );
  }

  function openDeleteConfirm(student) {
    setDeleteTarget(student);
    setDeleteStep(1);
    setDeleteConfirmedCheck(false);
    setErrorMsg('');
  }

  async function executePermanentDelete() {
    if (!supabase || !deleteTarget) return;
    setDeleting(true);
    setErrorMsg('');
    setStatusMsg('');

    const { error } = await supabase.rpc('delete_student_account', {
      target_user_id: deleteTarget.id
    });

    setDeleting(false);
    if (error) {
      setErrorMsg(
        error.message?.includes('delete_student_account')
          ? 'دالة delete_student_account غير منشأة في Supabase بعد؛ يرجى تنفيذ كود SQL في Supabase.'
          : `تعذر حذف الحساب: ${error.message}`
      );
      setDeleteTarget(null);
      return;
    }

    const removedName = deleteTarget.full_name;
    setStudents((prev) => prev.filter((s) => s.id !== deleteTarget.id));
    setDeleteTarget(null);
    setStatusMsg(`تم حذف حساب «${removedName}» وسجله نهائياً من المنصة.`);
  }

  return (
    <div className="space-y-5">
      <AdminPlatformSettingsCard />

      {/* شريط التحكم والفلترة */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-800" />
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
                إدارة حسابات الطلاب، التجميد، والرسائل المباشرة
              </h3>
              <p className="text-[11px] text-gray-500">
                إرسال رسائل التحفيز والإنذار، متابعة حالة قراءتها، وإيقاف أو حذف الحسابات عند الضرورة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadUsersData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث القائمة</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
          <div className="sm:col-span-4 relative flex items-center">
            <Search className="w-4 h-4 text-gray-400 absolute right-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم..."
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-cream-300 bg-cream-50/70 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedHalqaId}
              onChange={(e) => setSelectedHalqaId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/70 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
            >
              <option value="all">جميع الأفواج ({students.length})</option>
              {halqat.map((h) => (
                <option key={h.id} value={h.id}>
                  الفوج: {h.name}
                </option>
              ))}
            </select>
          </div>

          {isAdmin && (
            <div className="sm:col-span-3">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/70 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
              >
                <option value="all">الطلبة والأساتذة</option>
                <option value="pending">طلبة بانتظار الفوج</option>
                <option value="student">الطلبة فقط</option>
                <option value="teacher">الأساتذة فقط ({teachersList.length})</option>
              </select>
            </div>
          )}

          <div className={`${isAdmin ? 'sm:col-span-2' : 'sm:col-span-5'} flex items-center justify-end gap-1.5 font-bold`}>
            <span className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200">
              نشط: {students.filter((s) => !s.is_suspended).length}
            </span>
            <span className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200">
              موقوف: {students.filter((s) => s.is_suspended).length}
            </span>
          </div>
        </div>

        {isAdmin && halqat.length > 0 && teachersList.length > 0 && (
          <div className="bg-cream-50 border border-cream-300 rounded-2xl p-3 space-y-2 text-xs">
            <div className="font-extrabold text-emerald-950">
              إسناد الأفواج للأساتذة (تحكم المشرف العام):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {halqat.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between gap-2 bg-white border border-cream-300 rounded-xl px-2.5 py-1.5"
                >
                  <span className="font-bold text-emerald-950 truncate">
                    {h.name}
                  </span>
                  <select
                    value={h.teacher_id || ''}
                    onChange={(e) =>
                      handleAssignHalqaTeacher(h.id, e.target.value)
                    }
                    className="max-w-[55%] bg-cream-50 border border-cream-300 rounded-lg px-2 py-1 text-[11px] font-bold text-emerald-900"
                  >
                    <option value="">مشترك / غير مسند</option>
                    {teachersList.map((t) => (
                      <option key={t.id} value={t.id}>
                        أ. {t.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {!supportsSuspension && (
          <div className="bg-amber-50 border border-amber-300 text-amber-900 px-3.5 py-2 rounded-xl text-xs font-bold">
            ملاحظة: عمود <code>is_suspended</code> غير مُنشأ في Supabase بعد؛ نفّذ كود SQL المرفق لتفعيل التجميد المؤقت وحذف الحسابات.
          </div>
        )}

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

      {/* جدول الطلاب وأزرار التحكم */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm overflow-x-auto">
        {filteredStudents.length === 0 ? (
          <p className="text-xs text-gray-500 bg-cream-50 p-4 rounded-xl text-center">
            لا يوجد طلاب مطابقون للبحث أو الفوج المحدد.
          </p>
        ) : (
          <table className="w-full text-right text-xs min-w-[780px]">
            <thead>
              <tr className="border-b border-cream-300 text-gray-500">
                <th className="py-2.5 px-2">الطالب والحالة</th>
                <th className="py-2.5 px-2">الفوج</th>
                <th className="py-2.5 px-2">ملخص المواظبة</th>
                <th className="py-2.5 px-2">حالة الرسائل</th>
                <th className="py-2.5 px-2">إجراءات الإدارة والتواصل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {filteredStudents.map((st) => {
                const isSuspended = Boolean(st.is_suspended);
                const att = statsByStudent[st.id];
                const msgInfo = latestMessageByStudent[st.id];

                return (
                  <tr
                    key={st.id}
                    className={
                      isSuspended
                        ? 'bg-rose-50/40'
                        : 'hover:bg-cream-50/70 transition'
                    }
                  >
                    <td className="py-3 px-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-emerald-950">
                          {st.full_name || 'مستخدم بدون اسم'}
                        </span>
                        {st.role === 'teacher' && (
                          <span className="px-2 py-0.5 rounded-full bg-gold-400/25 text-emerald-950 border border-gold-400/60 text-[10px] font-extrabold">
                            أستاذ
                          </span>
                        )}
                        {isAdmin && (
                          <select
                            value={st.role}
                            onChange={(e) =>
                              handleChangeUserRole(st, e.target.value)
                            }
                            className="bg-cream-50 border border-cream-300 rounded-lg px-1.5 py-0.5 text-[10px] font-bold text-emerald-900"
                            title="تغيير الدور (طالب / أستاذ)"
                          >
                            <option value="student">طالب</option>
                            <option value="teacher">أستاذ</option>
                          </select>
                        )}
                        {isSuspended ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-extrabold">
                            <Lock className="w-3 h-3" />
                            <span>موقوف مؤقتاً</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                            <UserCheck className="w-3 h-3" />
                            <span>نشط</span>
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-2">
                      <select
                        value={st.halqa_id || ''}
                        onChange={(e) => handleAssignHalqa(st.id, e.target.value)}
                        className="bg-cream-50 border border-cream-300 rounded-lg px-2 py-1 text-[11px] font-bold text-emerald-950"
                      >
                        <option value="">بدون فوج</option>
                        {halqat.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3 px-2">
                      {att && att.totalSessions > 0 ? (
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full font-extrabold text-[11px] ${
                              att.needsAttention
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-emerald-50 text-emerald-900'
                            }`}
                          >
                            {att.attendanceRate}%
                          </span>
                          <span className="text-[11px] text-gray-500">
                            (غياب {att.absentCount})
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>

                    <td className="py-3 px-2">
                      {msgInfo ? (
                        <div className="space-y-0.5 text-[11px]">
                          {msgInfo.latest.is_read ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <CheckCheck className="w-3.5 h-3.5" />
                              <span>
                                قُرئت ({formatArabicDateTime(msgInfo.latest.read_at)})
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{msgInfo.unread} غير مقروءة</span>
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-400">
                          لا توجد رسائل
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setMessagingStudent(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-extrabold transition"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" />
                          <span>إرسال رسالة / تنبيه</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleSuspend(st)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition ${
                            isSuspended
                              ? 'bg-emerald-800 hover:bg-emerald-900 text-white border-emerald-800'
                              : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                          }`}
                        >
                          {isSuspended ? (
                            <>
                              <Unlock className="w-3.5 h-3.5" />
                              <span>إعادة التفعيل</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>إيقاف مؤقت</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openDeleteConfirm(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-extrabold transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف نهائي</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* نافذة إرسال رسالة للطالب */}
      <SendMessagePopover
        student={messagingStudent}
        isOpen={Boolean(messagingStudent)}
        onClose={() => setMessagingStudent(null)}
        onSent={() => loadUsersData()}
      />

      {/* نافذة التأكيد المزدوجة لحذف الطالب نهائياً */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-2 border-rose-500 max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-2.5 text-rose-800">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-extrabold">
                  حذف حساب الطالب نهائياً
                </h4>
                <p className="text-xs text-rose-700 font-bold">
                  الطالب: {deleteTarget.full_name}
                </p>
              </div>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-4 text-xs text-gray-700 leading-relaxed">
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 space-y-1.5">
                  <p className="font-extrabold text-rose-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>تنبيه هام (الخطوة 1 من 2):</span>
                  </p>
                  <p>
                    الحذف النهائي يزيل حساب الطالب وسجل الحضور وتقدم الدروس والتصحيحات والرسائل بالكامل دون إمكانية الاسترجاع. إذا أردت تجميده مؤقتاً فقط فاستخدم زر «إيقاف مؤقت».
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="px-4 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 font-bold"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteStep(2)}
                    className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-extrabold"
                  >
                    المتابعة للتأكيد الثاني
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs text-gray-700 leading-relaxed">
                <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 space-y-2.5">
                  <p className="font-extrabold text-rose-900">
                    التأكيد النهائي (الخطوة 2 من 2):
                  </p>
                  <label className="flex items-start gap-2 cursor-pointer font-bold text-emerald-950">
                    <input
                      type="checkbox"
                      checked={deleteConfirmedCheck}
                      onChange={(e) => setDeleteConfirmedCheck(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>
                      أؤكد رغبتي في حذف حساب «{deleteTarget.full_name}» وجميع سجلاته نهائياً من المنصة.
                    </span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setDeleteTarget(null)}
                    className="px-4 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 font-bold"
                  >
                    تراجع
                  </button>
                  <button
                    type="button"
                    disabled={!deleteConfirmedCheck || deleting}
                    onClick={executePermanentDelete}
                    className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-extrabold disabled:opacity-40"
                  >
                    {deleting ? 'جارٍ الحذف النهائي...' : 'تأكيد الحذف النهائي'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
