import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

function formatWhiteboardError(err) {
  const msg = err?.message || '';
  if (
    msg.includes('whiteboards') &&
    (msg.includes('does not exist') ||
      msg.includes('schema cache') ||
      err?.code === '42P01')
  ) {
    return 'جدول السبورات (whiteboards) غير مُنشأ في قاعدة البيانات بعد؛ يرجى تنفيذ كود SQL الخاص به في Supabase.';
  }
  return msg || 'حدث خطأ أثناء الاتصال بقاعدة البيانات';
}

export function useWhiteboards({ enabled = true } = {}) {
  const { user, isStaff, profile } = useAuth();
  const [whiteboards, setWhiteboards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadWhiteboards = useCallback(async () => {
    if (!enabled || !supabase || !user) return;
    setLoading(true);
    setErrorMsg('');

    let query = supabase
      .from('whiteboards')
      .select(
        'id, teacher_id, halqa_id, title, board_data, is_published, created_at, updated_at'
      )
      .order('updated_at', { ascending: false });

    if (!isStaff) {
      query = query.eq('is_published', true);
    }

    const { data, error } = await query;
    setLoading(false);

    if (error) {
      setErrorMsg(formatWhiteboardError(error));
      return;
    }

    if (data) {
      // تصفية إضافية آمنة لطالب الفوج بجانب سياسات RLS
      const visible = isStaff
        ? data
        : data.filter(
            (row) => !row.halqa_id || row.halqa_id === profile?.halqa_id
          );
      setWhiteboards(visible);
    }
  }, [enabled, user, isStaff, profile?.halqa_id]);

  useEffect(() => {
    loadWhiteboards();
  }, [loadWhiteboards]);

  const saveWhiteboard = useCallback(
    async ({ id, title, halqaId, boardData, isPublished }) => {
      if (!supabase || !user || !isStaff) {
        return { error: 'غير مصرح بحفظ السبورة' };
      }

      setSaving(true);
      setErrorMsg('');

      const cleanTitle = (title || '').trim() || 'سبورة شرح بدون عنوان';
      const nowIso = new Date().toISOString();
      const normalizedHalqaId =
        halqaId && halqaId !== 'all' ? halqaId : null;

      if (id) {
        const { data, error } = await supabase
          .from('whiteboards')
          .update({
            title: cleanTitle,
            halqa_id: normalizedHalqaId,
            board_data: boardData || {},
            is_published: Boolean(isPublished),
            updated_at: nowIso
          })
          .eq('id', id)
          .select()
          .single();

        setSaving(false);
        if (error) {
          const formatted = formatWhiteboardError(error);
          setErrorMsg(formatted);
          return { error: formatted };
        }

        setWhiteboards((prev) =>
          [data, ...prev.filter((w) => w.id !== data.id)].sort(
            (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
          )
        );
        return { data };
      }

      const { data, error } = await supabase
        .from('whiteboards')
        .insert({
          teacher_id: user.id,
          halqa_id: normalizedHalqaId,
          title: cleanTitle,
          board_data: boardData || {},
          is_published: Boolean(isPublished),
          created_at: nowIso,
          updated_at: nowIso
        })
        .select()
        .single();

      setSaving(false);
      if (error) {
        const formatted = formatWhiteboardError(error);
        setErrorMsg(formatted);
        return { error: formatted };
      }

      setWhiteboards((prev) => [data, ...prev]);
      return { data };
    },
    [user, isStaff]
  );

  const deleteWhiteboard = useCallback(
    async (id) => {
      if (!supabase || !id || !isStaff) return { error: 'تعذر الحذف' };
      const { error } = await supabase
        .from('whiteboards')
        .delete()
        .eq('id', id);

      if (error) {
        const formatted = formatWhiteboardError(error);
        setErrorMsg(formatted);
        return { error: formatted };
      }

      setWhiteboards((prev) => prev.filter((w) => w.id !== id));
      return { ok: true };
    },
    [isStaff]
  );

  return {
    whiteboards,
    loading,
    saving,
    errorMsg,
    loadWhiteboards,
    saveWhiteboard,
    deleteWhiteboard
  };
}
