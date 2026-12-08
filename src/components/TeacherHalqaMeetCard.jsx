import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  MessageCircle,
  Radio,
  RefreshCw,
  Save,
  Settings2,
  Sparkles,
  Users,
  Video
} from 'lucide-react';
import { useClassroomRoster } from '../hooks/useClassroomRoster';
import { supabase } from '../lib/supabase';
import {
  isHomeworkCompletedForCurrent,
  normalizeSafeHttpUrl
} from '../utils/meetHelper';
import {
  buildHalqaWhatsappReminderText,
  normalizeHalqaSettings,
  WEEKLY_DAY_OPTIONS
} from '../utils/pacingAndReminderHelper';

export default function TeacherHalqaMeetCard({
  onOpenTadabbur,
  onHalqaSettingsChange
}) {
  const {
    halqat,
    students,
    selectedHalqaId,
    setSelectedHalqaId,
    reloadRoster
  } = useClassroomRoster(true);

  const [expanded, setExpanded] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [waCopied, setWaCopied] = useState(false);

  const [meetUrl, setMeetUrl] = useState('');
  const [scheduleText, setScheduleText] = useState('');
  const [scheduleDay, setScheduleDay] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [nextHomework, setNextHomework] = useState('');
  const [enableTadabbur, setEnableTadabbur] = useState(false);
  const [sessionDuration, setSessionDuration] = useState(60);
  const [openingMinutes, setOpeningMinutes] = useState(5);
  const [closingMinutes, setClosingMinutes] = useState(5);

  const [homeworkRows, setHomeworkRows] = useState([]);
  const [pendingTadabburCount, setPendingTadabburCount] = useState(0);
  const [supportsMeetSchema, setSupportsMeetSchema] = useState(true);
  const [supportsHwTable, setSupportsHwTable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const selectedHalqa = useMemo(
    () => halqat.find((h) => h.id === selectedHalqaId) || null,
    [halqat, selectedHalqaId]
  );

  const halqaStudents = useMemo(() => {
    if (!selectedHalqaId || selectedHalqaId === 'all') return [];
    return students.filter((s) => s.halqa_id === selectedHalqaId);
  }, [students, selectedHalqaId]);

  useEffect(() => {
    if (!selectedHalqa) return;
    const norm = normalizeHalqaSettings(selectedHalqa.settings);
    setMeetUrl(selectedHalqa.meet_url || '');
    setScheduleText(selectedHalqa.schedule_text || '');
    setScheduleDay(selectedHalqa.schedule_day || '');
    setScheduleTime(selectedHalqa.schedule_time || '');
    setNextHomework(selectedHalqa.next_homework || '');
    setEnableTadabbur(norm.enable_tadabbur_corner);
    setSessionDuration(norm.session_duration_minutes);
    setOpeningMinutes(norm.opening_minutes);
    setClosingMinutes(norm.closing_minutes);
    setStatusMsg('');
    if (onHalqaSettingsChange) onHalqaSettingsChange(norm);
  }, [selectedHalqa, onHalqaSettingsChange]);

  const loadHalqaActivity = useCallback(async () => {
    if (!supabase || !selectedHalqaId || selectedHalqaId === 'all') {
      setHomeworkRows([]);
      setPendingTadabburCount(0);
      return;
    }

    const [hwRes, tdRes] = await Promise.all([
      supabase
        .from('homework_checks')
        .select('student_id, homework_snapshot, completed_at')
        .eq('halqa_id', selectedHalqaId),
      supabase
        .from('student_tadabbur')
        .select('id', { count: 'exact', head: true })
        .eq('halqa_id', selectedHalqaId)
        .eq('is_presented', false)
    ]);

    if (hwRes.error) {
      if (
        hwRes.error.code === '42P01' ||
        hwRes.error.message?.includes('homework_checks')
      ) {
        setSupportsHwTable(false);
      }
    } else {
      setSupportsHwTable(true);
      setHomeworkRows(hwRes.data || []);
    }

    if (!tdRes.error && typeof tdRes.count === 'number') {
      setPendingTadabburCount(tdRes.count);
    }
  }, [selectedHalqaId]);

  useEffect(() => {
    loadHalqaActivity();
  }, [loadHalqaActivity]);

  const completedHomeworkCount = useMemo(() => {
    const activeHw = selectedHalqa?.next_homework || '';
    const studentIdSet = new Set(halqaStudents.map((s) => s.id));
    return homeworkRows.filter(
      (row) =>
        studentIdSet.has(row.student_id) &&
        isHomeworkCompletedForCurrent(row, activeHw)
    ).length;
  }, [homeworkRows, halqaStudents, selectedHalqa?.next_homework]);

  async function handleSaveMeetSettings(e) {
    e.preventDefault();
    if (!supabase || !selectedHalqa) return;

    const rawUrl = meetUrl.trim();
    const safeUrl = rawUrl ? normalizeSafeHttpUrl(rawUrl) : '';
    if (rawUrl && !safeUrl) {
      setStatusMsg('يرجى إدخال رابط Google Meet صحيح يبدأ بـ https://');
      return;
    }

    const nextSettings = normalizeHalqaSettings({
      enable_tadabbur_corner: enableTadabbur,
      session_duration_minutes: sessionDuration,
      opening_minutes: openingMinutes,
      closing_minutes: closingMinutes
    });

    setSaving(true);
    setStatusMsg('');

    const fullPayload = {
      meet_url: safeUrl,
      schedule_text: scheduleText.trim(),
      schedule_day: scheduleDay,
      schedule_time: scheduleTime.trim(),
      next_homework: nextHomework.trim(),
      settings: nextSettings
    };

    let { error } = await supabase
      .from('halqat')
      .update(fullPayload)
      .eq('id', selectedHalqa.id);

    // تراجع لطيف إذا لم تُنفَّذ أعمدة القسم 13 (settings / schedule_day) في Supabase بعد
    if (
      error &&
      (error.code === '42703' ||
        error.message?.includes('settings') ||
        error.message?.includes('schedule_day'))
    ) {
      const retry = await supabase
        .from('halqat')
        .update({
          meet_url: safeUrl,
          schedule_text: scheduleText.trim(),
          next_homework: nextHomework.trim()
        })
        .eq('id', selectedHalqa.id);
      error = retry.error;
      if (!retry.error) {
        setStatusMsg(
          'تم حفظ الرابط والواجب؛ نفّذ كود SQL للقسم ١٣ لتفعيل حفظ إعدادات التوقيت وركن «آية استوقفتني».'
        );
      }
    }

    setSaving(false);

    if (error) {
      if (
        error.code === '42703' ||
        error.message?.includes('meet_url') ||
        error.message?.includes('next_homework')
      ) {
        setSupportsMeetSchema(false);
        setStatusMsg(
          'أعمدة البث والواجب غير مضافة لجدول halqat في Supabase بعد؛ نفّذ كود SQL المرفق أولاً.'
        );
      } else {
        setStatusMsg(`تعذر الحفظ: ${error.message}`);
      }
      return;
    }

    setSupportsMeetSchema(true);
    setMeetUrl(safeUrl);
    if (onHalqaSettingsChange) onHalqaSettingsChange(nextSettings);
    await reloadRoster();
    await loadHalqaActivity();
    if (!statusMsg) {
      setStatusMsg('تم حفظ إعدادات الفوج والموعد والطقوس التدبرية بنجاح.');
    }
  }

  async function handleToggleLive() {
    if (!supabase || !selectedHalqa) return;
    setSaving(true);
    setStatusMsg('');

    const nextLive = !Boolean(selectedHalqa.is_session_live);
    const { error } = await supabase
      .from('halqat')
      .update({ is_session_live: nextLive })
      .eq('id', selectedHalqa.id);

    setSaving(false);

    if (error) {
      if (
        error.code === '42703' ||
        error.message?.includes('is_session_live')
      ) {
        setSupportsMeetSchema(false);
        setStatusMsg(
          'عمود is_session_live غير مضاف في Supabase بعد؛ نفّذ كود SQL المرفق أولاً.'
        );
      } else {
        setStatusMsg(`تعذر تغيير حالة البث: ${error.message}`);
      }
      return;
    }

    setSupportsMeetSchema(true);
    await reloadRoster();
    setStatusMsg(
      nextLive
        ? `تم تفعيل البث المباشر لفوج «${selectedHalqa.name}» وسيظهر التنبيه لطلابك فوراً.`
        : `تم إنهاء البث المباشر لفوج «${selectedHalqa.name}».`
    );
  }

  if (halqat.length === 0) {
    return null;
  }

  const isLive = Boolean(selectedHalqa?.is_session_live);
  const safeLiveUrl = normalizeSafeHttpUrl(selectedHalqa?.meet_url || '');
  const waReminderText = buildHalqaWhatsappReminderText({
    halqaName: selectedHalqa?.name || '',
    scheduleText:
      selectedHalqa?.schedule_text ||
      `${WEEKLY_DAY_OPTIONS.find((d) => d.code === selectedHalqa?.schedule_day)?.label || ''} ${selectedHalqa?.schedule_time || ''}`.trim(),
    meetUrl: safeLiveUrl,
    nextHomework: selectedHalqa?.next_homework || '',
    enableTadabbur: Boolean(selectedHalqa?.settings?.enable_tadabbur_corner)
  });

  async function handleCopyWaReminder() {
    try {
      await navigator.clipboard.writeText(waReminderText);
      setWaCopied(true);
      setTimeout(() => setWaCopied(false), 2000);
    } catch {
      // تجاهل إذا منع المتصفح الحافظة
    }
  }

  return (
    <section
      className={`rounded-3xl border-2 p-4 sm:p-5 shadow-sm space-y-3 print:hidden transition ${
        isLive
          ? 'bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white border-gold-400'
          : 'bg-white text-emerald-950 border-cream-300'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              isLive
                ? 'bg-gold-400 text-emerald-950'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            <Video className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-extrabold">
                غرفة Google Meet ومتابعة الفوج:
              </span>
              <select
                value={selectedHalqaId}
                onChange={(e) => setSelectedHalqaId(e.target.value)}
                className="px-2.5 py-1 rounded-xl border border-cream-300 bg-cream-50 text-emerald-950 text-xs font-extrabold focus:outline-none"
              >
                {halqat.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>

              {isLive && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold animate-pulse">
                  <Radio className="w-3.5 h-3.5" />
                  <span>بث مباشر الآن</span>
                </span>
              )}
            </div>

            <div
              className={`flex flex-wrap items-center gap-3 text-[11px] mt-1 ${
                isLive ? 'text-emerald-100/90' : 'text-gray-600'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-gold-500" />
                <span>
                  تحضير الواجب:{' '}
                  <strong className={isLive ? 'text-gold-300' : 'text-emerald-900'}>
                    {supportsHwTable
                      ? `${completedHomeworkCount} من ${halqaStudents.length} طالباً أتمّوا التحضير`
                      : `${halqaStudents.length} طالباً في الفوج`}
                  </strong>
                </span>
              </span>
              {selectedHalqa?.schedule_text && (
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5 text-gold-500" />
                  <span>{selectedHalqa.schedule_text}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {safeLiveUrl && (
            <a
              href={safeLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition ${
                isLive
                  ? 'bg-white/15 hover:bg-white/25 text-white border-white/25'
                  : 'bg-cream-50 hover:bg-cream-100 text-emerald-950 border-cream-300'
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>فتح Meet</span>
            </a>
          )}

          {onOpenTadabbur && (
            <button
              type="button"
              onClick={() => onOpenTadabbur(selectedHalqaId)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border transition ${
                isLive
                  ? 'bg-gold-400 text-emerald-950 border-gold-300'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-gold-400/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>آية استوقفتني</span>
              {pendingTadabburCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-800 text-white text-[10px]">
                  {pendingTadabburCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setWaOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
              isLive
                ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>تذكير واتساب للفوج 💬</span>
          </button>

          <button
            type="button"
            onClick={handleToggleLive}
            disabled={saving || !selectedHalqa}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold shadow-sm transition disabled:opacity-50 ${
              isLive
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-emerald-800 hover:bg-emerald-900 text-white'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>
              {isLive
                ? 'إنهاء البث المباشر على Google Meet'
                : 'بدء البث المباشر على Google Meet'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
              isLive
                ? 'bg-emerald-900/70 hover:bg-emerald-900 text-gold-300 border-gold-400/50'
                : 'bg-cream-100 hover:bg-cream-200 text-emerald-950 border-cream-300'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{expanded ? 'إخفاء الإعدادات' : 'إعدادات الفوج والمؤقت'}</span>
          </button>

          <button
            type="button"
            onClick={loadHalqaActivity}
            title="تحديث عداد التحضير ومشاركات التدبر"
            className={`p-2 rounded-xl border transition ${
              isLive
                ? 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                : 'bg-cream-50 hover:bg-cream-100 text-emerald-900 border-cream-300'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!supportsMeetSchema && (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl px-3.5 py-2 text-xs font-bold">
          أعمدة البث والواجب غير مُنشأة في جدول halqat بعد؛ نفّذ كود SQL المرفق.
        </div>
      )}

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-xl px-3.5 py-2 text-xs font-bold flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {waOpen && (
        <div className="bg-cream-50 text-emerald-950 border-2 border-emerald-700/30 rounded-2xl p-4 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-emerald-950">
              رسالة التذكير الجاهزة لمجموعة واتساب الفوج:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyWaReminder}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-cream-100 border border-cream-300 font-bold"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{waCopied ? 'تم النسخ ✓' : 'نسخ النص'}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(waReminderText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>فتح في واتساب</span>
              </a>
            </div>
          </div>
          <pre className="whitespace-pre-wrap font-sans bg-white border border-cream-300 rounded-xl p-3 text-xs leading-relaxed text-gray-800">
            {waReminderText}
          </pre>
        </div>
      )}

      {expanded && (
        <form
          onSubmit={handleSaveMeetSettings}
          className="pt-3 border-t border-black/10 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs bg-cream-50/95 text-emerald-950 p-4 rounded-2xl border border-cream-300"
        >
          <div className="md:col-span-5">
            <label className="block font-bold text-gray-700 mb-1">
              رابط غرفة Google Meet
            </label>
            <input
              type="text"
              dir="ltr"
              value={meetUrl}
              onChange={(e) => setMeetUrl(e.target.value)}
              placeholder="https://meet.google.com/abc-defg-hij"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white text-left focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block font-bold text-gray-700 mb-1">
              يوم الحصة الرئيسي (للتقويم)
            </label>
            <select
              value={scheduleDay}
              onChange={(e) => setScheduleDay(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white font-bold"
            >
              <option value="">حسب النص المكتوب</option>
              {WEEKLY_DAY_OPTIONS.map((d) => (
                <option key={d.code} value={d.code}>
                  كل يوم {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block font-bold text-gray-700 mb-1">
              الساعة
            </label>
            <input
              type="time"
              dir="ltr"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white font-bold"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-bold text-gray-700 mb-1">
              مدة الحصة (دقيقة)
            </label>
            <input
              type="number"
              min={15}
              max={240}
              value={sessionDuration}
              onChange={(e) => setSessionDuration(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white font-bold"
            />
          </div>

          <div className="md:col-span-6">
            <label className="block font-bold text-gray-700 mb-1">
              نص موعد الحصص (يظهر للطلاب)
            </label>
            <input
              type="text"
              value={scheduleText}
              onChange={(e) => setScheduleText(e.target.value)}
              placeholder="مثال: الإثنين والخميس — 20:00 بتوقيت المغرب"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block font-bold text-gray-700 mb-1">
              وقفة البداية (دقائق)
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={openingMinutes}
              onChange={(e) => setOpeningMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white font-bold"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block font-bold text-gray-700 mb-1">
              وقت آية استوقفتني (دقائق)
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={closingMinutes}
              onChange={(e) => setClosingMinutes(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white font-bold"
            />
          </div>

          <div className="md:col-span-9">
            <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1">
              <ClipboardList className="w-3.5 h-3.5 text-emerald-800" />
              <span>واجب التحضير والمراجعة للحصة القادمة</span>
            </label>
            <input
              type="text"
              value={nextHomework}
              onChange={(e) => setNextHomework(e.target.value)}
              placeholder="مثال: مراجعة باب هاء الضمير وتلاوة سورة المزمل برواية ورش"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold shadow transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'جارٍ الحفظ...' : 'حفظ إعدادات الفوج'}</span>
            </button>
          </div>

          <div className="md:col-span-12 pt-1">
            <label className="inline-flex items-center gap-2 font-extrabold text-emerald-950 cursor-pointer bg-amber-50 border border-gold-400/60 px-3.5 py-2 rounded-xl">
              <input
                type="checkbox"
                checked={enableTadabbur}
                onChange={(e) => setEnableTadabbur(e.target.checked)}
              />
              <Sparkles className="w-4 h-4 text-gold-600" />
              <span>
                تفعيل ركن الطالب «آية استوقفتني ✨» (اختياري لآخر {closingMinutes} دقائق من الحصة لهذا الفوج فقط)
              </span>
            </label>
          </div>
        </form>
      )}
    </section>
  );
}
