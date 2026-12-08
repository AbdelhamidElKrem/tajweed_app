import { supabase } from '../lib/supabase';

export const MESSAGE_TYPES = [
  {
    value: 'motivation',
    label: 'تحفيز وتشجيع',
    emoji: '🌟',
    btnActive: 'bg-emerald-800 text-white border-emerald-800 shadow-sm',
    btnIdle: 'bg-white text-emerald-900 border-cream-300 hover:bg-emerald-50',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    modalFrame: 'border-gold-400 bg-gradient-to-b from-emerald-50/70 via-cream-50 to-white',
    modalHeader: 'from-emerald-950 via-emerald-900 to-emerald-950 text-gold-300'
  },
  {
    value: 'reminder',
    label: 'تذكير بالواجب',
    emoji: '📖',
    btnActive: 'bg-gold-500 text-emerald-950 border-gold-500 shadow-sm',
    btnIdle: 'bg-white text-amber-900 border-cream-300 hover:bg-amber-50',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    modalFrame: 'border-gold-500 bg-gradient-to-b from-amber-50/60 via-cream-50 to-white',
    modalHeader: 'from-emerald-900 via-emerald-800 to-emerald-900 text-gold-200'
  },
  {
    value: 'warning',
    label: 'إنذار بالغياب',
    emoji: '⚠️',
    btnActive: 'bg-rose-700 text-white border-rose-700 shadow-sm',
    btnIdle: 'bg-white text-rose-900 border-cream-300 hover:bg-rose-50',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    modalFrame: 'border-rose-500 bg-gradient-to-b from-rose-50/80 via-amber-50/30 to-white',
    modalHeader: 'from-rose-900 via-rose-800 to-amber-900 text-white'
  }
];

export const QUICK_MESSAGE_PRESETS = [
  {
    type: 'motivation',
    label: 'تشجيع على الهمة والحفظ',
    body: 'بارك الله في همتك يا طالبي، واصل الحفظ والمراجعة.'
  },
  {
    type: 'motivation',
    label: 'إشادة بأداء الحصة',
    body: 'أداء مميز وإتقان واضح في تلاوة اليوم؛ زادك الله توفيقاً وثباتاً.'
  },
  {
    type: 'reminder',
    label: 'تذكير بالمراجعة والواجب',
    body: 'تذكير مهم: يرجى مراجعة الدرس الأخير ومواضع التصحيح في المصحف قبل الحصة القادمة.'
  },
  {
    type: 'warning',
    label: 'تنبيه بتكرار الغياب',
    body: 'تنبيه: تكرر غيابك مؤخراً، يرجى الالتزام والحضور أو إبلاغ الأستاذ بعذرك.'
  },
  {
    type: 'warning',
    label: 'إنذار قبل إيقاف الحساب',
    body: 'إنذار مهم: استمرار الغياب بدون عذر قد يؤدي إلى إيقاف الحساب مؤقتاً لحين التواصل مع أستاذ الحلقة.'
  }
];

export function getMessageTypeMeta(type) {
  return (
    MESSAGE_TYPES.find((m) => m.value === type) || MESSAGE_TYPES[0]
  );
}

export function isMissingMessagesTableError(err) {
  const msg = err?.message || '';
  return (
    msg.includes('student_messages') &&
    (msg.includes('does not exist') ||
      msg.includes('schema cache') ||
      err?.code === '42P01')
  );
}

export function formatMessageError(err) {
  if (isMissingMessagesTableError(err)) {
    return 'جدول الرسائل (student_messages) غير مُنشأ في قاعدة البيانات بعد؛ يرجى تنفيذ كود SQL في Supabase.';
  }
  return err?.message || 'حدث خطأ أثناء معالجة الرسالة';
}

export function formatArabicDateTime(isoStr) {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleString('ar-MA', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export async function sendStudentMessage({
  teacherId,
  studentId,
  type = 'motivation',
  title = 'رسالة خاصة من أستاذك',
  body,
  isAuto = false
}) {
  if (!supabase || !teacherId || !studentId || !(body || '').trim()) {
    return { error: 'بيانات الرسالة غير مكتملة' };
  }

  const { data, error } = await supabase
    .from('student_messages')
    .insert({
      teacher_id: teacherId,
      student_id: studentId,
      type,
      title: (title || '').trim() || 'رسالة خاصة من أستاذك',
      body: body.trim(),
      is_auto: Boolean(isAuto)
    })
    .select()
    .single();

  if (error) {
    return { error: formatMessageError(error), rawError: error };
  }
  return { data };
}
