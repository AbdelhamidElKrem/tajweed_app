import { useEffect, useState } from 'react';
import { CheckCircle2, MailOpen } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  formatArabicDateTime,
  getMessageTypeMeta,
  isMissingMessagesTableError
} from '../utils/messageHelper';

export default function TeacherAlertsModal() {
  const { user, isStaff, isSuspended } = useAuth();
  const [unreadMessages, setUnreadMessages] = useState([]);
  const [acknowledging, setAcknowledging] = useState(false);

  useEffect(() => {
    if (!supabase || !user || isStaff || isSuspended) {
      setUnreadMessages([]);
      return;
    }

    async function loadUnread() {
      const { data, error } = await supabase
        .from('student_messages')
        .select('*')
        .eq('student_id', user.id)
        .eq('is_read', false)
        .order('created_at', { ascending: true });

      if (error) {
        if (!isMissingMessagesTableError(error)) {
          console.error(error);
        }
        return;
      }

      if (data) setUnreadMessages(data);
    }

    loadUnread();
  }, [user, isStaff, isSuspended]);

  if (!user || isStaff || isSuspended || unreadMessages.length === 0) {
    return null;
  }

  const currentMsg = unreadMessages[0];
  const meta = getMessageTypeMeta(currentMsg.type);

  async function handleAcknowledge() {
    if (!supabase || !currentMsg) return;
    setAcknowledging(true);

    const nowIso = new Date().toISOString();
    const { error } = await supabase
      .from('student_messages')
      .update({
        is_read: true,
        read_at: nowIso
      })
      .eq('id', currentMsg.id);

    setAcknowledging(false);
    if (!error) {
      setUnreadMessages((prev) => prev.filter((m) => m.id !== currentMsg.id));
    }
  }

  return (
    <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className={`w-full max-w-lg rounded-3xl border-2 shadow-2xl overflow-hidden ${meta.modalFrame}`}
      >
        <div
          className={`bg-gradient-to-l ${meta.modalHeader} px-5 py-4 border-b border-gold-400/40 flex items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-lg">
              <MailOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">
                {currentMsg.title || 'رسالة خاصة من أستاذك'}
              </h3>
              <p className="text-[11px] opacity-85">
                {unreadMessages.length > 1
                  ? `رسالة ١ من ${unreadMessages.length} رسائل جديدة`
                  : 'رسالة موجّهة إليك من أستاذ الحلقة'}
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-xl border text-xs font-extrabold ${meta.badgeClass}`}
          >
            {meta.emoji} {meta.label}
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 font-bold">
            <span>تاريخ الإرسال: {formatArabicDateTime(currentMsg.created_at)}</span>
            {currentMsg.is_auto && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                تنبيه تلقائي من سجل المواظبة
              </span>
            )}
          </div>

          <div className="bg-white border-2 border-cream-300 rounded-2xl p-4 sm:p-5 text-sm sm:text-base font-semibold text-emerald-950 leading-relaxed shadow-sm">
            {currentMsg.body}
          </div>

          <button
            type="button"
            onClick={handleAcknowledge}
            disabled={acknowledging}
            className={`w-full py-3 rounded-2xl font-extrabold text-sm shadow-md transition flex items-center justify-center gap-2 ${
              currentMsg.type === 'warning'
                ? 'bg-rose-700 hover:bg-rose-800 text-white'
                : 'bg-emerald-800 hover:bg-emerald-900 text-white'
            } disabled:opacity-50`}
          >
            <CheckCircle2 className="w-5 h-5 text-gold-400" />
            <span>
              {acknowledging
                ? 'جارٍ تسجيل القراءة...'
                : 'قرأت الرسالة واطلعت عليها ✓'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
