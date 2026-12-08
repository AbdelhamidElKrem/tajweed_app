import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Radio,
  Sparkles,
  Video
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  isHomeworkCompletedForCurrent,
  normalizeSafeHttpUrl
} from '../utils/meetHelper';

export default function StudentMeetHubCard() {
  const { user, profile } = useAuth();
  const halqaId = profile?.halqa_id || null;

  const [halqa, setHalqa] = useState(null);
  const [hwCheck, setHwCheck] = useState(null);
  const [savingHw, setSavingHw] = useState(false);
  const [hwMsg, setHwMsg] = useState('');

  const loadMeetAndHomework = useCallback(async () => {
    if (!supabase || !user || !halqaId) return;

    const [{ data: hq }, { data: chk, error: chkErr }] = await Promise.all([
      supabase.from('halqat').select('*').eq('id', halqaId).maybeSingle(),
      supabase
        .from('homework_checks')
        .select('*')
        .eq('halqa_id', halqaId)
        .eq('student_id', user.id)
        .maybeSingle()
    ]);

    if (hq) setHalqa(hq);
    if (!chkErr) setHwCheck(chk || null);
  }, [halqaId, user]);

  useEffect(() => {
    loadMeetAndHomework();
  }, [loadMeetAndHomework]);

  useEffect(() => {
    if (!supabase || !halqaId) return undefined;

    const channel = supabase
      .channel(`halqa-meet-${halqaId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'halqat',
          filter: `id=eq.${halqaId}`
        },
        (payload) => {
          if (payload?.new) setHalqa(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [halqaId]);

  if (!halqaId || !halqa) return null;

  const isLive = Boolean(halqa.is_session_live);
  const safeMeetUrl = normalizeSafeHttpUrl(halqa.meet_url);
  const hasSchedule = Boolean((halqa.schedule_text || '').trim());
  const hasHomework = Boolean((halqa.next_homework || '').trim());

  // لا نعرض بطاقة فارغة تماماً إذا لم يضبط الأستاذ أي بيانات بعد
  if (!isLive && !safeMeetUrl && !hasSchedule && !hasHomework) {
    return null;
  }

  const isDone = isHomeworkCompletedForCurrent(hwCheck, halqa.next_homework);

  async function handleToggleHomework() {
    if (!supabase || !user || !halqaId) return;
    setSavingHw(true);
    setHwMsg('');

    if (isDone) {
      const { error } = await supabase
        .from('homework_checks')
        .delete()
        .eq('halqa_id', halqaId)
        .eq('student_id', user.id);

      setSavingHw(false);
      if (!error) {
        setHwCheck(null);
      }
      return;
    }

    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('homework_checks')
      .upsert(
        {
          halqa_id: halqaId,
          student_id: user.id,
          homework_snapshot: String(halqa.next_homework || '').trim(),
          completed_at: nowIso
        },
        { onConflict: 'halqa_id,student_id' }
      )
      .select()
      .single();

    setSavingHw(false);
    if (error) {
      setHwMsg('لم يُفعّل جدول متابعة الواجبات في قاعدة البيانات بعد.');
      return;
    }

    if (data) setHwCheck(data);
  }

  return (
    <section
      className={`rounded-3xl border-2 p-4 sm:p-5 shadow-sm space-y-4 print:hidden transition ${
        isLive
          ? 'bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white border-gold-400 shadow-lg'
          : 'bg-white text-emerald-950 border-emerald-800/30'
      }`}
    >
      {/* شريط البث المباشر إذا كان مفعّلاً */}
      {isLive && (
        <div className="rounded-2xl bg-gold-400 text-emerald-950 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-rose-600 text-white shrink-0 animate-pulse">
              <Radio className="w-5 h-5" />
            </span>
            <div>
              <div className="text-sm sm:text-base font-extrabold">
                الحصة مباشرة الآن — {halqa.name}
              </div>
              <div className="text-[11px] font-bold text-emerald-950/85">
                الأستاذ في انتظاركم في قاعة Google Meet؛ افتح مصحفك وانضم الآن
              </div>
            </div>
          </div>

          {safeMeetUrl && (
            <a
              href={safeMeetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 text-gold-300 text-xs sm:text-sm font-extrabold shadow transition shrink-0"
            >
              <Video className="w-4 h-4" />
              <span>انضم عبر Google Meet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                isLive
                  ? 'bg-white/15 text-gold-300 border border-gold-400/40'
                  : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>حصتك القادمة وواجب التحضير • {halqa.name}</span>
            </span>

            {hasSchedule && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  isLive
                    ? 'bg-emerald-950/60 text-emerald-100'
                    : 'bg-cream-100 text-emerald-950 border border-cream-300'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5 text-gold-600" />
                <span>{halqa.schedule_text}</span>
              </span>
            )}
          </div>

          {hasHomework && (
            <div
              className={`rounded-2xl p-3 text-xs sm:text-sm flex items-start gap-2 ${
                isLive
                  ? 'bg-white/10 text-cream-50 border border-white/15'
                  : 'bg-cream-50/90 text-emerald-950 border border-cream-300'
              }`}
            >
              <ClipboardList
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  isLive ? 'text-gold-300' : 'text-emerald-800'
                }`}
              />
              <div>
                <span className="font-extrabold">واجب التحضير والمراجعة: </span>
                <span className="leading-relaxed">{halqa.next_homework}</span>
              </div>
            </div>
          )}

          {hwMsg && (
            <p className="text-[11px] font-bold text-amber-600">{hwMsg}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleHomework}
            disabled={savingHw}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold border shadow-sm transition disabled:opacity-50 ${
              isDone
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-500'
                : isLive
                  ? 'bg-white text-emerald-950 hover:bg-cream-100 border-white'
                  : 'bg-gold-400 hover:bg-gold-500 text-emerald-950 border-gold-500/40'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isDone ? 'أتممت التحضير والمراجعة ✓' : 'تأكيد إتمام التحضير والمراجعة ✓'}
            </span>
          </button>

          {!isLive && safeMeetUrl && (
            <a
              href={safeMeetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold shadow-sm transition"
            >
              <Video className="w-4 h-4 text-gold-300" />
              <span>غرفة Google Meet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
