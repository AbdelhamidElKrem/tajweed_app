import { useCallback, useEffect, useState } from 'react';
import {
  CheckCheck,
  Clock,
  MessageSquarePlus,
  Send,
  Sparkles,
  X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  formatArabicDateTime,
  formatMessageError,
  getMessageTypeMeta,
  MESSAGE_TYPES,
  QUICK_MESSAGE_PRESETS,
  sendStudentMessage
} from '../utils/messageHelper';

export default function SendMessagePopover({
  student,
  isOpen,
  onClose,
  defaultType = 'motivation',
  onSent
}) {
  const { user } = useAuth();
  const [msgType, setMsgType] = useState(defaultType);
  const [title, setTitle] = useState('رسالة خاصة من أستاذك');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [recentMessages, setRecentMessages] = useState([]);

  const loadHistory = useCallback(async () => {
    if (!isOpen || !supabase || !student?.id) return;
    const { data, error } = await supabase
      .from('student_messages')
      .select('*')
      .eq('student_id', student.id)
      .order('created_at', { ascending: false })
      .limit(8);

    if (error) {
      setErrorMsg(formatMessageError(error));
      return;
    }
    if (data) setRecentMessages(data);
  }, [isOpen, student?.id]);

  useEffect(() => {
    if (isOpen) {
      setMsgType(defaultType || 'motivation');
      setTitle('رسالة خاصة من أستاذك');
      setBody('');
      setFeedback('');
      setErrorMsg('');
      loadHistory();
    }
  }, [isOpen, student?.id, defaultType, loadHistory]);

  if (!isOpen || !student) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user || !body.trim()) return;

    setSending(true);
    setFeedback('');
    setErrorMsg('');

    const res = await sendStudentMessage({
      teacherId: user.id,
      studentId: student.id,
      type: msgType,
      title,
      body,
      isAuto: false
    });

    setSending(false);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }

    if (res.data) {
      setRecentMessages((prev) => [res.data, ...prev]);
      setBody('');
      setFeedback('تم إرسال الرسالة؛ ستظهر للطالب منبثقة فور دخوله المنصة.');
      if (onSent) onSent(res.data);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl border-2 border-emerald-800/40 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white px-5 py-3.5 border-b-2 border-gold-400/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-gold-400" />
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-gold-300">
                إرسال رسالة / تنبيه للطالب: {student.full_name}
              </h3>
              <p className="text-[11px] text-emerald-100/80">
                تظهر الرسالة كبطاقة منبثقة إلزامية القراءة عند دخول الطالب
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-rose-900/70 hover:bg-rose-800 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            {/* نوع الرسالة */}
            <div className="space-y-1.5">
              <label className="block font-extrabold text-emerald-950">
                نوع الرسالة:
              </label>
              <div className="flex flex-wrap gap-2">
                {MESSAGE_TYPES.map((mt) => (
                  <button
                    key={mt.value}
                    type="button"
                    onClick={() => setMsgType(mt.value)}
                    className={`px-3 py-1.5 rounded-xl border font-extrabold transition flex items-center gap-1.5 ${
                      msgType === mt.value ? mt.btnActive : mt.btnIdle
                    }`}
                  >
                    <span>{mt.emoji}</span>
                    <span>{mt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* أزرار القوالب السريعة */}
            <div className="space-y-1.5 bg-cream-50 border border-cream-300 rounded-2xl p-3">
              <div className="flex items-center gap-1.5 font-extrabold text-gold-600 text-[11px]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>أزرار جاهزة لنصوص سريعة:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_MESSAGE_PRESETS.map((preset, idx) => {
                  const meta = getMessageTypeMeta(preset.type);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setMsgType(preset.type);
                        setBody(preset.body);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-cream-100 border border-cream-300 text-[11px] font-bold text-emerald-950 transition"
                    >
                      {meta.emoji} {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">
                عنوان البطاقة (اختياري)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="رسالة خاصة من أستاذك"
                className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">
                نص الرسالة الموجهة للطالب
              </label>
              <textarea
                rows={3}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب رسالتك التحفيزية أو التنبيهية هنا..."
                className="w-full px-3 py-2.5 rounded-xl border border-cream-300 bg-cream-50/40 text-xs sm:text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-300 text-rose-800 px-3 py-2 rounded-xl font-bold">
                {errorMsg}
              </div>
            )}
            {feedback && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-3 py-2 rounded-xl font-bold">
                {feedback}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sending || !body.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold shadow transition disabled:opacity-50"
              >
                <Send className="w-4 h-4 text-gold-400" />
                <span>{sending ? 'جارٍ الإرسال...' : 'إرسال الرسالة للطالب'}</span>
              </button>
            </div>
          </form>

          {/* سجل الرسائل المرسلة وحالة القراءة */}
          <div className="pt-3 border-t border-cream-200 space-y-2">
            <div className="text-xs font-extrabold text-emerald-950">
              آخر الرسائل المرسلة لهذا الطالب وحالة قراءتها ({recentMessages.length})
            </div>

            {recentMessages.length === 0 ? (
              <p className="text-[11px] text-gray-500 bg-cream-50 p-2.5 rounded-xl">
                لم تُرسَل أي رسائل لهذا الطالب بعد.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {recentMessages.map((msg) => {
                  const meta = getMessageTypeMeta(msg.type);
                  return (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-cream-300 bg-cream-50/70 p-2.5 text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${meta.badgeClass}`}
                          >
                            {meta.emoji} {meta.label}
                          </span>
                          {msg.is_auto && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                              إنذار تلقائي
                            </span>
                          )}
                        </div>

                        {msg.is_read ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700">
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>
                              قُرئت {msg.read_at ? `(${formatArabicDateTime(msg.read_at)})` : '✓'}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700">
                            <Clock className="w-3.5 h-3.5" />
                            <span>بانتظار القراءة</span>
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700 leading-relaxed">{msg.body}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
