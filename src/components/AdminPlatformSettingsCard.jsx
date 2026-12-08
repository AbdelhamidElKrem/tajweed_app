import { useEffect, useState } from 'react';
import { MessageCircle, Save, Settings2 } from 'lucide-react';
import { usePlatformSettings } from '../hooks/usePlatformSettings';

export default function AdminPlatformSettingsCard() {
  const { settings, supportsSettings, saving, saveSettings } =
    usePlatformSettings();

  const [open, setOpen] = useState(false);
  const [whatsapp, setWhatsapp] = useState('');
  const [welcomeText, setWelcomeText] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setWhatsapp(settings.teacher_whatsapp || '');
    setWelcomeText(settings.welcome_pending_text || '');
  }, [settings.teacher_whatsapp, settings.welcome_pending_text]);

  async function handleSave(e) {
    e.preventDefault();
    setMsg('');
    const res = await saveSettings({
      teacher_whatsapp: whatsapp,
      welcome_pending_text: welcomeText
    });
    if (res.error) {
      setMsg(res.error);
    } else {
      setMsg('تم حفظ إعدادات الترحيب ورابط الواتساب بنجاح.');
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0">
            <MessageCircle className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-extrabold text-emerald-950">
              إعدادات شاشة «بانتظار التفعيل» والتواصل عبر واتساب
            </h4>
            <p className="text-[11px] text-gray-500">
              {settings.teacher_whatsapp
                ? `رقم/رابط واتساب المفعل: ${settings.teacher_whatsapp}`
                : 'أضف رقم الواتساب ليظهر للطلاب الجدد زر تواصل مباشر مع الأستاذ.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 border border-cream-300 text-xs font-bold transition"
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>{open ? 'إغلاق الإعدادات' : 'تعديل الترحيب والواتساب'}</span>
        </button>
      </div>

      {!supportsSettings && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 px-3 py-2 rounded-xl text-xs font-bold">
          جدول <code>platform_settings</code> غير مُنشأ في Supabase بعد؛ نفّذ كود SQL المرفق لحفظ التعديلات في قاعدة البيانات.
        </div>
      )}

      {open && (
        <form
          onSubmit={handleSave}
          className="pt-3 border-t border-cream-200 grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs"
        >
          <div className="sm:col-span-4">
            <label className="block font-bold text-gray-700 mb-1">
              رقم الواتساب (مع رمز الدولة) أو رابط المجموعة
            </label>
            <input
              type="text"
              dir="ltr"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+212612345678"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50 text-left focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="sm:col-span-6">
            <label className="block font-bold text-gray-700 mb-1">
              النص الترحيبي للطلاب بانتظار التفعيل
            </label>
            <input
              type="text"
              value={welcomeText}
              onChange={(e) => setWelcomeText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50 focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold shadow transition disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'حفظ...' : 'حفظ'}</span>
            </button>
          </div>

          {msg && (
            <div className="sm:col-span-12 bg-emerald-50 border border-emerald-300 text-emerald-950 px-3 py-2 rounded-xl font-bold">
              {msg}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
