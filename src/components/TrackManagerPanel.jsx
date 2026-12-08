import { useState } from 'react';
import { BookOpen, FolderKanban, Globe, Lock, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function TrackManagerPanel({
  tracks = [],
  onTracksChanged,
  supportsTracks = true
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState('halqa_only');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  async function handleCreateTrack(e) {
    e.preventDefault();
    if (!supabase || !title.trim()) return;
    setSaving(true);
    setMsg('');

    const { error } = await supabase.from('course_tracks').insert({
      title: title.trim(),
      description: description.trim(),
      visibility,
      sort_order: tracks.length + 1
    });

    setSaving(false);
    if (error) {
      setMsg(
        error.code === '42P01' || error.message?.includes('course_tracks')
          ? 'جدول المسارات (course_tracks) غير مُنشأ في Supabase بعد؛ نفّذ كود SQL المرفق أولاً.'
          : error.message
      );
      return;
    }

    setTitle('');
    setDescription('');
    setVisibility('halqa_only');
    setMsg('تمت إضافة المسار التعليمي بنجاح.');
    if (onTracksChanged) await onTracksChanged();
  }

  async function handleToggleVisibility(track) {
    if (!supabase) return;
    const nextVis = track.visibility === 'public' ? 'halqa_only' : 'public';
    const { error } = await supabase
      .from('course_tracks')
      .update({ visibility: nextVis })
      .eq('id', track.id);
    if (!error && onTracksChanged) {
      await onTracksChanged();
    }
  }

  async function handleDeleteTrack(track) {
    if (!supabase) return;
    const ok = window.confirm(
      `هل تريد حذف المسار «${track.title}»؟ (ستبقى الدروس دون حذف وتتحول إلى بدون مسار)`
    );
    if (!ok) return;
    const { error } = await supabase
      .from('course_tracks')
      .delete()
      .eq('id', track.id);
    if (!error && onTracksChanged) {
      await onTracksChanged();
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-emerald-950">
          <FolderKanban className="w-4 h-4 text-gold-600" />
          <span>إدارة المسارات التعليمية وصلاحيات الجمهور ({tracks.length})</span>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 text-xs font-bold border border-cream-300 transition"
        >
          {open ? 'إخفاء إدارة المسارات' : 'إدارة المسارات / إضافة مسار'}
        </button>
      </div>

      {!supportsTracks && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl px-3 py-2 text-xs font-bold">
          جداول المسارات (`course_tracks`) وحقول الظهور غير مُنشأة في Supabase بعد؛ نفّذ كود SQL المرفق لتفعيل تقسيم المسارات وتتبع الفقرات لكل فوج.
        </div>
      )}

      {open && (
        <div className="space-y-3 pt-2 border-t border-cream-200 text-xs">
          {tracks.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {tracks.map((tr) => {
                const isPublic = tr.visibility === 'public';
                return (
                  <div
                    key={tr.id}
                    className="rounded-xl border border-cream-300 bg-cream-50/70 p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 font-extrabold text-emerald-950">
                        <BookOpen className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                        <span className="truncate">{tr.title}</span>
                      </div>
                      {tr.description && (
                        <p className="text-[11px] text-gray-600 line-clamp-2">
                          {tr.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(tr)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-extrabold transition ${
                          isPublic
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                        title="تبديل صلاحية الظهور"
                      >
                        {isPublic ? (
                          <>
                            <Globe className="w-3 h-3" />
                            <span>متاح للعموم</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>للأفواج فقط</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteTrack(tr)}
                        className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="حذف المسار"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <form
            onSubmit={handleCreateTrack}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-cream-50 border border-cream-300 rounded-xl p-3 items-end"
          >
            <div className="sm:col-span-4">
              <label className="block font-bold text-gray-700 mb-1">
                اسم المسار الجديد
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: شرح المقدمة الجزرية"
                className="w-full px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white font-bold"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block font-bold text-gray-700 mb-1">
                وصف مختصر
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="نبذة عن المسار..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-gray-700 mb-1">
                الظهور
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg border border-cream-300 bg-white font-bold"
              >
                <option value="halqa_only">للأفواج فقط</option>
                <option value="public">متاح للعموم</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white font-bold disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة مسار</span>
              </button>
            </div>
          </form>

          {msg && (
            <div className="text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 font-bold">
              {msg}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
