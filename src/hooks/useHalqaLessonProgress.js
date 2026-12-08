import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useHalqaLessonProgress(halqaId, lessonId) {
  const [completedSectionIds, setCompletedSectionIds] = useState([]);
  const [lastTaughtAt, setLastTaughtAt] = useState(null);
  const [savingProgress, setSavingProgress] = useState(false);

  const loadProgress = useCallback(async () => {
    if (!supabase || !halqaId || halqaId === 'all' || !lessonId) {
      setCompletedSectionIds([]);
      setLastTaughtAt(null);
      return;
    }

    const { data, error } = await supabase
      .from('halqa_lesson_progress')
      .select('completed_section_ids, last_taught_at')
      .eq('halqa_id', halqaId)
      .eq('lesson_id', lessonId)
      .maybeSingle();

    if (!error && data) {
      setCompletedSectionIds(data.completed_section_ids || []);
      setLastTaughtAt(data.last_taught_at || null);
    } else {
      setCompletedSectionIds([]);
      setLastTaughtAt(null);
    }
  }, [halqaId, lessonId]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const toggleSectionCompleted = useCallback(
    async (sectionId) => {
      if (!supabase || !halqaId || halqaId === 'all' || !lessonId || !sectionId) {
        return { error: 'اختر فوجاً محدداً أولاً لتتبع فقراته' };
      }

      setSavingProgress(true);
      const exists = completedSectionIds.includes(sectionId);
      const nextIds = exists
        ? completedSectionIds.filter((id) => id !== sectionId)
        : [...completedSectionIds, sectionId];
      const nowIso = new Date().toISOString();

      const { data, error } = await supabase
        .from('halqa_lesson_progress')
        .upsert(
          {
            halqa_id: halqaId,
            lesson_id: lessonId,
            completed_section_ids: nextIds,
            last_taught_at: nowIso
          },
          { onConflict: 'halqa_id,lesson_id' }
        )
        .select()
        .single();

      setSavingProgress(false);
      if (error) {
        return { error: error.message };
      }

      if (data) {
        setCompletedSectionIds(data.completed_section_ids || []);
        setLastTaughtAt(data.last_taught_at || nowIso);
      }
      return { data };
    },
    [halqaId, lessonId, completedSectionIds]
  );

  return {
    completedSectionIds,
    lastTaughtAt,
    savingProgress,
    toggleSectionCompleted,
    reloadProgress: loadProgress
  };
}
