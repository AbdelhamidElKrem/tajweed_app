import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Edit3,
  Send,
  Sparkles,
  Trash2,
  Users
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { getAllSurahs, getSurahByNumber } from '../utils/warshHelper';

export default function AyahTadabburCorner({ halqa }) {
  const { user, profile } = useAuth();
  const halqaId = halqa?.id || profile?.halqa_id || null;
  const isEnabled = Boolean(halqa?.settings?.enable_tadabbur_corner);

  const surahs = useMemo(() => getAllSurahs(), []);
  const [surahNumber, setSurahNumber] = useState(1);
  const [ayahNumber, setAyahNumber] = useState(1);
  const [manualMode, setManualMode] = useState(false);
  const [manualText, setManualText] = useState('');
  const [reflectionText, setReflectionText] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [editingId, setEditingId] = useState(null);

  const [entries, setEntries] = useState([]);
  const [supportsTable, setSupportsTable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const selectedSurah = useMemo(
    () => getSurahByNumber(surahNumber),
    [surahNumber]
  );

  const autoAyahText = useMemo(() => {
    const found = selectedSurah?.ayahs?.find(
      (a) => a.ayah === Number(ayahNumber)
    );
    return found?.text || '';
  }, [selectedSurah, ayahNumber]);

  const effectiveAyahText = manualMode ? manualText.trim() : autoAyahText.trim();

  const loadTadabburEntries = useCallback(async () => {
    if (!supabase || !user || !halqaId || !isEnabled) return;

    const { data, error } = await supabase
      .from('student_tadabbur')
      .select('*, profiles:student_id(full_name)')
      .eq('halqa_id', halqaId)
      .order('created_at', { ascending: false });

    if (error) {
      if (
        error.code === '42P01' ||
        error.message?.includes('student_tadabbur')
      ) {
        setSupportsTable(false);
      }
      return;
    }

    setSupportsTable(true);
    setEntries(data || []);
  }, [user, halqaId, isEnabled]);

  useEffect(() => {
    loadTadabburEntries();
  }, [loadTadabburEntries]);

  if (!halqaId || !isEnabled || !supportsTable) {
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!supabase || !user || !halqaId || !effectiveAyahText) return;

    setSaving(true);
    setStatusMsg('');

    const payload = {
      halqa_id: halqaId,
      student_id: user.id,
      surah_number: Number(surahNumber),
      ayah_number: Number(ayahNumber),
      ayah_text: effectiveAyahText,
      reflection_text: reflectionText.trim(),
      is_shared_with_halqa: isShared
    };

    const res = editingId
      ? await supabase
          .from('student_tadabbur')
          .update(payload)
          .eq('id', editingId)
          .eq('student_id', user.id)
      : await supabase.from('student_tadabbur').insert(payload);

    setSaving(false);

    if (res.error) {
      setStatusMsg(`تعذر الإرسال: ${res.error.message}`);
      return;
    }

    setEditingId(null);
    setReflectionText('');
    setManualText('');
    setManualMode(false);
    setStatusMsg('تم إرسال مشاركتك في ركن «آية استوقفتني» بنجاح!');
    await loadTadabburEntries();
  }

  function startEdit(item) {
    setEditingId(item.id);
    setSurahNumber(item.surah_number);
    setAyahNumber(item.ayah_number);
    setManualMode(true);
    setManualText(item.ayah_text || '');
    setReflectionText(item.reflection_text || '');
    setIsShared(Boolean(item.is_shared_with_halqa));
    setStatusMsg('');
  }

  async function handleDelete(id) {
    if (!supabase || !user) return;
    const { error } = await supabase
      .from('student_tadabbur')
      .delete()
      .eq('id', id)
      .eq('student_id', user.id);

    if (!error) {
      setEntries((prev) => prev.filter((x) => x.id !== id));
    }
  }

  const pendingEntries = entries.filter((e) => !e.is_presented);

  return (
    <section className="rounded-3xl border-2 border-gold-400/70 bg-gradient-to-l from-amber-50/70 via-white to-cream-50 p-4 sm:p-6 shadow-sm space-y-4 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-gold-400 border border-gold-400/60 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
              آية استوقفتني ✨ (تحضير لآخر ٥ دقائق في الحصة)
            </h3>
            <p className="text-[11px] sm:text-xs text-gray-600">
              اختر آية من وردك استوقفتك معانيها أو أحكامها ليُعرض نصها في ختام الحصة وتشترك في تدبرها مع أستاذك وزملائك.
            </p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-extrabold">
          مشاركات الفوج الجاهزة: {pendingEntries.length}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5">
            <label className="block font-bold text-gray-700 mb-1">
              السورة
            </label>
            <select
              value={surahNumber}
              onChange={(e) => {
                setSurahNumber(Number(e.target.value));
                setAyahNumber(1);
                setManualMode(false);
              }}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white font-bold text-emerald-950"
            >
              {surahs.map((s) => (
                <option key={s.number} value={s.number}>
                  {String(s.number).padStart(3, '0')} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block font-bold text-gray-700 mb-1">
              رقم الآية
            </label>
            <input
              type="number"
              min={1}
              max={selectedSurah?.ayahs?.length || 286}
              value={ayahNumber}
              onChange={(e) => {
                setAyahNumber(Math.max(1, Number(e.target.value) || 1));
                setManualMode(false);
              }}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white font-bold text-emerald-950"
            />
          </div>

          <div className="sm:col-span-4 flex items-end">
            <button
              type="button"
              onClick={() => {
                if (!manualMode && !manualText) setManualText(autoAyahText);
                setManualMode((v) => !v);
              }}
              className="w-full px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 border border-cream-300 font-bold transition"
            >
              {manualMode ? 'استخدام نص المصحف التلقائي' : 'تعديل / كتابة الآية يدوياً'}
            </button>
          </div>
        </div>

        {/* عرض نص الآية برسم ورش أو حقل الكتابة اليدوية */}
        {manualMode ? (
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              نص الآية الكريمة
            </label>
            <textarea
              rows={2}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50 font-mushaf text-xl leading-[2.2] text-emerald-950"
            />
          </div>
        ) : (
          <div className="rounded-2xl border border-gold-400/60 bg-cream-50 p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-gold-600 mb-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {selectedSurah?.name} — آية {ayahNumber} (رسم مصحف ورش):
              </span>
            </div>
            <p className="font-mushaf text-xl sm:text-2xl leading-[2.25] text-emerald-950">
              {autoAyahText || 'الآية غير متوفرة في هذا الرقم'}
            </p>
          </div>
        )}

        <div>
          <label className="block font-bold text-gray-700 mb-1">
            ما الذي استوقفك فيها؟ (اختياري — يمكنك الاكتفاء باختيار الآية وشرحها شفهياً في الحصة)
          </label>
          <textarea
            rows={2}
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
            placeholder="اكتب خاطرة تدبرية موجزة أو حكماً تجويدياً لاحظته في الآية..."
            className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 font-bold text-emerald-950 cursor-pointer">
            <input
              type="checkbox"
              checked={isShared}
              onChange={(e) => setIsShared(e.target.checked)}
            />
            <span>مشاركة في ركن الفوج مع الأستاذ والزملاء</span>
          </label>

          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setManualMode(false);
                  setReflectionText('');
                }}
                className="px-3 py-2 rounded-xl bg-cream-100 text-gray-700 font-bold"
              >
                إلغاء التعديل
              </button>
            )}
            <button
              type="submit"
              disabled={saving || !effectiveAyahText}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white font-extrabold shadow transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? 'جارٍ الإرسال...'
                  : editingId
                    ? 'حفظ التعديل'
                    : 'إرسال للأستاذ للحصة القادمة'}
              </span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}
      </form>

      {/* قائمة مشاركات الطالب والفوج */}
      {entries.length > 0 && (
        <div className="pt-3 border-t border-cream-200 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-950">
            <Users className="w-3.5 h-3.5 text-emerald-800" />
            <span>المشاركات المسجلة ({entries.length})</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto">
            {entries.map((item) => {
              const sObj = getSurahByNumber(item.surah_number);
              const isMine = item.student_id === user?.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3 text-xs space-y-1.5 ${
                    item.is_presented
                      ? 'bg-emerald-50/50 border-emerald-200 opacity-85'
                      : 'bg-white border-cream-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-emerald-950">
                      {sObj?.name} (آية {item.ayah_number}) •{' '}
                      {isMine ? 'مشاركتك' : item.profiles?.full_name || 'طالب'}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      {item.is_presented ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                          عُرضت ✓
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                          بانتظار العرض
                        </span>
                      )}

                      {isMine && !item.is_presented && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="p-1 rounded hover:bg-cream-100 text-emerald-800"
                            title="تعديل"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="p-1 rounded hover:bg-rose-50 text-rose-600"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="font-mushaf text-base leading-[2] text-gray-900 line-clamp-2">
                    {item.ayah_text}
                  </p>
                  {item.reflection_text && (
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                      {item.reflection_text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
