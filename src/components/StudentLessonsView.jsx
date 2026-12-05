import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpenCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import LessonBlockRenderer from './blocks/LessonBlockRenderer';

export default function StudentLessonsView() {
  const { user } = useAuth();

  const [lessons, setLessons] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [quizScores, setQuizScores] = useState({});
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!supabase || !user) return;

    async function loadData() {
      const [{ data: lessonRows }, { data: progRows }] = await Promise.all([
        supabase
          .from('lessons')
          .select('*')
          .eq('is_published', true)
          .order('order_index', { ascending: true }),
        supabase
          .from('student_progress')
          .select('*')
          .eq('student_id', user.id)
      ]);

      if (lessonRows) {
        setLessons(lessonRows);
        if (lessonRows.length > 0) {
          setActiveLessonId(lessonRows[0].id);
        }
      }

      if (progRows) {
        const map = {};
        progRows.forEach((p) => {
          map[p.lesson_id] = p;
        });
        setProgressMap(map);
      }
    }

    loadData();
  }, [user]);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === activeLessonId) || null,
    [lessons, activeLessonId]
  );

  const completedCount = useMemo(
    () =>
      lessons.filter((l) => progressMap[l.id]?.is_completed).length,
    [lessons, progressMap]
  );

  const progressPct =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  async function handleCompleteLesson() {
    if (!supabase || !user || !activeLesson) return;
    setSaving(true);
    setStatusMsg('');

    const scoresForLesson = Object.values(quizScores[activeLesson.id] || {});
    const avgScore =
      scoresForLesson.length > 0
        ? Math.round(
            scoresForLesson.reduce((a, b) => a + b, 0) / scoresForLesson.length
          )
        : progressMap[activeLesson.id]?.quiz_score ?? null;

    const payload = {
      student_id: user.id,
      lesson_id: activeLesson.id,
      is_completed: true,
      quiz_score: avgScore,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('student_progress')
      .upsert(payload, { onConflict: 'student_id,lesson_id' })
      .select()
      .single();

    setSaving(false);
    if (error) {
      setStatusMsg(`تعذر حفظ التقدم: ${error.message}`);
      return;
    }

    if (data) {
      setProgressMap((prev) => ({ ...prev, [activeLesson.id]: data }));
      setStatusMsg('تم تسجيل إتمام الدرس وحفظ درجتك بنجاح!');
    }
  }

  return (
    <div className="space-y-5">
      {/* شريط التقدم العام */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
            <BookOpenCheck className="w-5 h-5 text-emerald-800" />
            <span>تقدمك في المسار التعليمي</span>
          </div>
          <span className="text-xs font-extrabold text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            {completedCount} / {lessons.length} دروس مكتملة ({progressPct}%)
          </span>
        </div>

        <div className="w-full h-3 bg-cream-100 rounded-full overflow-hidden border border-cream-300">
          <div
            className="h-full bg-gradient-to-l from-emerald-800 to-gold-400 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {lessons.length === 0 ? (
        <div className="bg-white rounded-2xl border border-cream-300 p-8 text-center text-xs text-gray-500">
          لم ينشر الأستاذ أي دروس بعد. سيتم إشعارك فور إضافة المسار التعليمي.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* قائمة الدروس */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-2">
            <h3 className="text-xs font-extrabold text-gray-500 pb-1 border-b border-cream-200">
              الدروس المتاحة ({lessons.length})
            </h3>
            <div className="space-y-1.5 max-h-[65vh] overflow-y-auto">
              {lessons.map((lesson) => {
                const prog = progressMap[lesson.id];
                const isDone = Boolean(prog?.is_completed);
                const isActive = activeLessonId === lesson.id;

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      setActiveLessonId(lesson.id);
                      setStatusMsg('');
                    }}
                    className={`w-full text-right p-3 rounded-xl border transition flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                        : 'bg-cream-50/70 border-cream-300 hover:bg-cream-100 text-emerald-950'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {lesson.title}
                      </div>
                      {prog?.quiz_score !== null &&
                        prog?.quiz_score !== undefined && (
                          <div
                            className={`text-[10px] mt-0.5 flex items-center gap-1 ${
                              isActive ? 'text-gold-300' : 'text-gold-600'
                            }`}
                          >
                            <Award className="w-3 h-3" />
                            <span>النتيجة: {prog.quiz_score}%</span>
                          </div>
                        )}
                    </div>

                    {isDone && (
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-gold-400' : 'text-emerald-700'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* عارض الدرس التفاعلي */}
          <div className="lg:col-span-8 space-y-4">
            {activeLesson && (
              <>
                <div className="bg-white rounded-2xl border border-cream-300 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-emerald-950">
                      {activeLesson.title}
                    </h3>
                    {activeLesson.description && (
                      <p className="text-xs text-gray-600 mt-1">
                        {activeLesson.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCompleteLesson}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow transition disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4 text-gold-400" />
                    <span>
                      {saving
                        ? 'جارٍ الحفظ...'
                        : progressMap[activeLesson.id]?.is_completed
                          ? 'تحديث النتيجة ✓'
                          : 'إتمام الدرس وحفظ النتيجة'}
                    </span>
                  </button>
                </div>

                {statusMsg && (
                  <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 px-4 py-2.5 rounded-xl text-xs font-bold">
                    {statusMsg}
                  </div>
                )}

                {(activeLesson.blocks || []).map((blk) => (
                  <LessonBlockRenderer
                    key={blk.id}
                    block={blk}
                    onQuizScore={(score) => {
                      setQuizScores((prev) => ({
                        ...prev,
                        [activeLesson.id]: {
                          ...(prev[activeLesson.id] || {}),
                          [blk.id]: score
                        }
                      }));
                    }}
                  />
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
