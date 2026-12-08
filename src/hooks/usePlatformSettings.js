import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export const DEFAULT_WELCOME_PENDING_TEXT =
  'مرحباً بك في منصة تعليم التجويد وتصحيح التلاوة برواية ورش عن نافع! حسابك الآن بانتظار المراجعة وتعيينك في الفوج المناسب من طرف الأستاذ، ويمكنك خلال هذه الأثناء تصفح الدروس التمهيدية المفتوحة للعموم.';

export function usePlatformSettings() {
  const [settings, setSettings] = useState({
    id: 'default',
    teacher_whatsapp: '',
    welcome_pending_text: DEFAULT_WELCOME_PENDING_TEXT
  });
  const [supportsSettings, setSupportsSettings] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('platform_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      if (
        error.code === '42P01' ||
        error.message?.includes('platform_settings')
      ) {
        setSupportsSettings(false);
      }
      setLoading(false);
      return;
    }

    setSupportsSettings(true);
    if (data) {
      setSettings({
        id: data.id,
        teacher_whatsapp: data.teacher_whatsapp || '',
        welcome_pending_text:
          data.welcome_pending_text || DEFAULT_WELCOME_PENDING_TEXT
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  async function saveSettings({ teacher_whatsapp, welcome_pending_text }) {
    if (!supabase) return { error: 'الاتصال بقاعدة البيانات غير مهيأ' };
    setSaving(true);

    const payload = {
      id: 'default',
      teacher_whatsapp: String(teacher_whatsapp || '').trim(),
      welcome_pending_text:
        String(welcome_pending_text || '').trim() || DEFAULT_WELCOME_PENDING_TEXT,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('platform_settings')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    setSaving(false);

    if (error) {
      return {
        error:
          error.code === '42P01' || error.message?.includes('platform_settings')
            ? 'جدول platform_settings غير مُنشأ في Supabase بعد؛ نفّذ كود SQL المرفق أولاً.'
            : error.message
      };
    }

    if (data) {
      setSupportsSettings(true);
      setSettings({
        id: data.id,
        teacher_whatsapp: data.teacher_whatsapp || '',
        welcome_pending_text:
          data.welcome_pending_text || DEFAULT_WELCOME_PENDING_TEXT
      });
    }

    return { data };
  }

  return {
    settings,
    supportsSettings,
    loading,
    saving,
    saveSettings,
    reloadSettings: loadSettings
  };
}
