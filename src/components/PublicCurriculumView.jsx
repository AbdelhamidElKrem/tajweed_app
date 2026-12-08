import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Globe, LogIn, Printer, Sparkles, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  buildPublicFallbackData,
  filterCurriculumForStudent
} from '../utils/curriculumFilter';
import LessonBlockRenderer from './blocks/LessonBlockRenderer';

export default function PublicCurriculumView({ onRequestAuth }) {
  const [tracks, setTracks] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFallbackPreview, setIsFallbackPreview] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadPublicCurriculum() {
      if (!supabase) {
        const fb = buildPublicFallbackData();
        if (!active) return;
        setTracks(fb.tracks);
        setLessons(fb.lessons);
        setActiveLessonId(fb.lessons[0]?.id || null);
        setIsFallbackPreview(true);
        setLoading(false);
        return;
      }

      const [trRes, lsRes] = await Promise.all([
        supabase
          .from('course_tracks')
          .select('*')
          .eq('visibility', 'public')
          .order('sort_order', { ascending: true }),
        supabase
          .from('lessons')
          .select('*')
          .eq('is_published', true)
          .order('order_index', { ascending: true })
      ]);

      if (!active) return;

      const missingSchema =
        trRes.error?.code === '42P01' ||
        lsRes.error?.message?.includes('visibility') ||
        trRes.error?.message?.includes('course_tracks');

      const filtered = missingSchema
        ? { accessibleTracks: [], accessibleLessons: [] }
        : filterCurriculumForStudent({
            tracks: trRes.data || [],
            lessons: lsRes.data || [],
            supportsTracks: true,
            halqaId: null
          });

      if (missingSchema || filtered.accessibleLessons.length === 0) {
        const fb = buildPublicFallbackData();
        setTracks(fb.tracks);
        setLessons(fb.lessons);
        setActiveLessonId(fb.lessons[0]?.id || null);
        setIsFallbackPreview(true);
        setLoading(false);
        return;
      }

      setTracks(filtered.accessibleTracks);
      setLessons(filtered.accessibleLessons);
      setActiveLessonId(filtered.accessibleLessons[0]?.id || null);
      setIsFallbackPreview(false);
      setLoading(false);
    }

    loadPublicCurriculum();
    return () => {
      active = false;
    };
  }, []);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === activeLessonId) || lessons[0] || null,
    [lessons, activeLessonId]
  );

  const activeTrack = useMemo(() => {
    if (activeLesson?.track_id) {
      return tracks.find((t) => t.id === activeLesson.track_id) || tracks[0] || null;
    }
    return tracks[0] || null;
  }, [tracks, activeLesson]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6 text-center text-xs font-bold text-emerald-900">
        جارٍ تحميل الدروس التمهيدية المفتوحة...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* ترويسة المسار العام للزوار */}
      <section className="rounded-3xl border-2 border-emerald-800/30 bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white p-5 sm:p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-400 text-emerald-950 text-[11px] font-extrabold">
            <Globe className="w-3.5 h-3.5" />
            <span>مسار تمهيدي مفتوح للزوار وعموم الراغبين</span>
          </div>
          <h2 className="text-lg sm:text-2xl font-extrabold text-white">
            {activeTrack?.title || 'الدروس التمهيدية للعموم'}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/85 max-w-3xl leading-relaxed">
            {activeTrack?.description ||
              'تصفح الدروس التأسيسية في علم التجويد ومبادئه العشرة قبل التسجيل والالتحاق بالأفواج المعتمدة.'}
          </p>
        </div>

        {onRequestAuth && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onRequestAuth('signup')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 text-xs font-extrabold shadow transition"
            >
              <UserPlus className="w-4 h-4" />
              <span>إنشاء حساب للانضمام للأفواج</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestAuth('login')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs font-bold transition"
            >
              <LogIn className="w-4 h-4" />
              <span>دخول الطلاب</span>
            </button>
          </div>
        )}
      </section>

      {isFallbackPreview && (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            معاينة تمهيدية تفاعلية من المنهج المعتمد برواية ورش — تصفّح الدروس بحرية، وسجّل للوصول إلى جميع الأبواب الـ ١٩ عند انضمامك لفوج.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* قائمة الدروس التمهيدية */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-950 pb-2 border-b border-cream-200">
            <BookOpen className="w-4 h-4 text-emerald-800" />
            <span>الدروس المتاحة للعموم ({lessons.length})</span>
          </div>

          <div className="space-y-1.5">
            {lessons.map((lesson, idx) => {
              const isActive = activeLesson?.id === lesson.id;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setActiveLessonId(lesson.id)}
                  className={`w-full text-right p-3 rounded-xl border transition ${
                    isActive
                      ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                      : 'bg-cream-50/70 border-cream-300 hover:bg-cream-100 text-emerald-950'
                  }`}
                >
                  <div className="text-xs font-extrabold">
                    {idx + 1}. {lesson.title}
                  </div>
                  {lesson.description && (
                    <div
                      className={`text-[11px] mt-1 line-clamp-2 ${
                        isActive ? 'text-emerald-100' : 'text-gray-600'
                      }`}
                    >
                      {lesson.description}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* محتوى الدرس التفاعلي */}
        <div className="lg:col-span-8 space-y-4 printable-lesson-area">
          {activeLesson && (
            <>
              <div className="bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-extrabold text-emerald-950">
                    {activeLesson.title}
                  </h3>
                  {activeLesson.description && (
                    <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                      {activeLesson.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 border border-cream-300 text-xs font-bold transition print:hidden"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة / حفظ كـ PDF</span>
                </button>
              </div>

              {(activeLesson.blocks || []).map((blk) => (
                <LessonBlockRenderer key={blk.id} block={blk} />
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
