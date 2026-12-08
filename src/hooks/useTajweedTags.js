import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { TAJWEED_RULES, hexToBgLight } from '../data/tajweedRules';

const LOCAL_STORAGE_KEY = 'tajweed_custom_tags_v1';

function readLocalTags() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalTags(tags) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tags));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeDbTag(row) {
  return {
    id: row.id,
    label: row.label,
    shortLabel: row.short_label || row.label,
    categoryGroup: row.category_group || 'مخصص',
    lessonId: row.lesson_id || null,
    color: row.color || '#065F46',
    bgLight: hexToBgLight(row.color || '#065F46'),
    border: row.color || '#065F46',
    isDefault: false
  };
}

export function useTajweedTags() {
  const { user, isStaff } = useAuth();
  const [customTags, setCustomTags] = useState(() => readLocalTags());
  const [lessons, setLessons] = useState([]);

  const loadTags = useCallback(async () => {
    if (!supabase || !user) return;
    try {
      const [{ data: tagRows, error: tagErr }, { data: lessonRows }] =
        await Promise.all([
          supabase
            .from('tajweed_tags')
            .select('*')
            .order('created_at', { ascending: true }),
          supabase
            .from('lessons')
            .select('id, title, order_index')
            .order('order_index', { ascending: true })
        ]);

      if (!tagErr && tagRows) {
        const normalized = tagRows.map(normalizeDbTag);
        setCustomTags(normalized);
        writeLocalTags(normalized);
      }
      if (lessonRows) {
        setLessons(lessonRows);
      }
    } catch {
      // في حال لم يُنفذ جدول tajweed_tags بعد، نعمل بأمان بالبيانات المحلية والافتراضية
    }
  }, [user]);

  useEffect(() => {
    loadTags();
  }, [loadTags]);

  const allTags = useMemo(
    () => [...TAJWEED_RULES, ...customTags],
    [customTags]
  );

  async function addCustomTag({
    label,
    shortLabel,
    categoryGroup = 'مخصص',
    color = '#065F46',
    lessonId = null
  }) {
    if (!isStaff || !label?.trim()) return null;
    const cleanLabel = label.trim();
    const cleanShort = (shortLabel || cleanLabel).trim();

    if (supabase && user) {
      try {
        const { data, error } = await supabase
          .from('tajweed_tags')
          .insert({
            teacher_id: user.id,
            lesson_id: lessonId || null,
            label: cleanLabel,
            short_label: cleanShort,
            category_group: categoryGroup.trim() || 'مخصص',
            color
          })
          .select()
          .single();

        if (!error && data) {
          const item = normalizeDbTag(data);
          setCustomTags((prev) => {
            const next = [...prev, item];
            writeLocalTags(next);
            return next;
          });
          return item;
        }
      } catch {
        // Fallback to local tag
      }
    }

    const fallbackItem = normalizeDbTag({
      id: `local_${Date.now()}`,
      label: cleanLabel,
      short_label: cleanShort,
      category_group: categoryGroup,
      lesson_id: lessonId || null,
      color
    });
    setCustomTags((prev) => {
      const next = [...prev, fallbackItem];
      writeLocalTags(next);
      return next;
    });
    return fallbackItem;
  }

  async function deleteCustomTag(tagId) {
    if (!isStaff || !tagId) return;
    if (supabase && !String(tagId).startsWith('local_')) {
      try {
        await supabase.from('tajweed_tags').delete().eq('id', tagId);
      } catch {
        // ignore if table absent
      }
    }
    setCustomTags((prev) => {
      const next = prev.filter((t) => t.id !== tagId);
      writeLocalTags(next);
      return next;
    });
  }

  function getTagsForLesson(lessonId) {
    if (!lessonId) return allTags;
    const linked = customTags.filter((t) => t.lessonId === lessonId);
    return linked.length > 0 ? [...linked, ...TAJWEED_RULES] : allTags;
  }

  return {
    allTags,
    customTags,
    lessons,
    addCustomTag,
    deleteCustomTag,
    getTagsForLesson,
    reloadTags: loadTags
  };
}
