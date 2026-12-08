import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  FolderKanban,
  Globe,
  Info,
  Lock
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  buildPublicFallbackData,
  filterCurriculumForStudent
} from '../utils/curriculumFilter';
import LessonBlockRenderer from './blocks/LessonBlockRenderer';

export default function StudentLessonsView() {
  const { user, profile } = useAuth();

  const [tracks, setTracks] = useState([]);
  const [supportsTracks, setSupportsTracks] = useState(true);
  const [lessons, setLessons] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [halqaSectionProgressMap, setHalqaSectionProgressMap] = useState({});
  const [halqaName, setHalqaName] = useState('');
  const [selectedTrackId, setSelectedTrackId] = useState('all');
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [quizScores, setQuizScores] = useState({});
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;

    async function loadData() {
      const halqaId = profile?.halqa_id || null;

      const [trRes, lsRes, progRes] = await Promise.all([
        supabase
          .from('course_tracks')
          .select('*')
          .order('sort_order', { ascending: true }),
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

      if (!active) return;

      const missingTracks =
        trRes.error &&
        (trRes.error.code === '42P01' ||
          trRes.error.message?.includes('course_tracks'));

      setSupportsTracks(!missingTracks);
      setTracks(missingTracks ? [] : trRes.data || []);
      setLessons(lsRes.data || []);

      if (progRes.data) {
        const map = {};
        progRes.data.forEach((p) => {
          map[p.lesson_id] = p;
        });
        setProgressMap(map);
      }

      if (halqaId) {
        const [hqRes, hlpRes] = await Promise.all([
          supabase.from('halqat').select('name').eq('id', halqaId).maybeSingle(),
          supabase
            .from('halqa_lesson_progress')
            .select('lesson_id, completed_section_ids')
            .eq('halqa_id', halqaId)
        ]);
        if (!active) return;
        setHalqaName(hqRes.data?.name || '');
        if (!hlpRes.error && hlpRes.data) {
          const secMap = {};
          hlpRes.data.forEach((row) => {
            secMap[row.lesson_id] = row.completed_section_ids || [];
          });
          setHalqaSectionProgressMap(secMap);
        }
      } else {
        setHalqaName('');
        setHalqaSectionProgressMap({});
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [user, profile?.halqa_id]);

  const { accessibleTracks, accessibleLessons, tracksById, usingFallback } =
    useMemo(() => {
      const filtered = filterCurriculumForStudent({
        tracks,
        lessons,
        supportsTracks,
        halqaId: profile?.halqa_id || null
      });

      if (
        !profile?.halqa_id &&
        supportsTracks &&
        filtered.accessibleLessons.length === 0
      ) {
        const fb = buildPublicFallbackData();
        const fbMap = {};
        fb.tracks.forEach((t) => {
          fbMap[t.id] = t;
        });
        return {
          accessibleTracks: fb.tracks,
          accessibleLessons: fb.lessons,
          tracksById: fbMap,
          usingFallback: true
        };
      }

      return { ...filtered, usingFallback: false };
    }, [tracks, lessons, supportsTracks, profile?.halqa_id]);

  const visibleLessons = useMemo(() => {
    if (selectedTrackId === 'all') return accessibleLessons;
    return accessibleLessons.filter((l) => l.track_id === selectedTrackId);
  }, [accessibleLessons, selectedTrackId]);

  useEffect(() => {
    if (visibleLessons.length === 0) {
      setActiveLessonId(null);
      return;
    }
    const stillVisible = visibleLessons.some((l) => l.id === activeLessonId);
    if (!stillVisible) {
      setActiveLessonId(visibleLessons[0].id);
    }
  }, [visibleLessons, activeLessonId]);

  const activeLesson = useMemo(
    () =>
      visibleLessons.find((l) => l.id === activeLessonId) ||
      visibleLessons[0] ||
      null,
    [visibleLessons, activeLessonId]
  );

  const completedCount = useMemo(
    () =>
      accessibleLessons.filter((l) => progressMap[l.id]?.is_completed).length,
    [accessibleLessons, progressMap]
  );

  const progressPct =
    accessibleLessons.length > 0
      ? Math.round((completedCount / accessibleLessons.length) * 100)
      : 0;

  async function handleCompleteLesson() {
    if (!supabase || !user || !activeLesson || usingFallback) return;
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
      {/* تنبيه الطالب الجديد قبل الانضمام لفوج */}
      {!profile?.halqa_id && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-950">
          <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-extrabold">
              حسابك غير مرتبط بفوج حاليّاً — تتصفح الآن الدروس التمهيدية المفتوحة للعموم
            </div>
            <p className="text-amber-900 leading-relaxed">
              تواصل مع أستاذ الحلقة ليُضيفك إلى فوجك المعتمد في المنصة، وبمجرد انضمامك ستُفتح لك جميع أبواب «مقرر دروس التجويد — رواية ورش عن نافع من طريق الأزرق» (١٩ باباً).
            </p>
          </div>
        </div>
      )}

      {/* شريط التقدم العام */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
            <BookOpenCheck className="w-5 h-5 text-emerald-800" />
            <span>
              تقدمك في المسار التعليمي {halqaName ? `• ${halqaName}` : ''}
            </span>
          </div>
          <span className="text-xs font-extrabold text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            {completedCount} / {accessibleLessons.length} دروس مكتملة ({progressPct}%)
          </span>
        </div>

        <div className="w-full h-3 bg-cream-100 rounded-full overflow-hidden border border-cream-300">
          <div
            className="h-full bg-gradient-to-l from-emerald-800 to-gold-400 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* بطاقات المسارات التعليمية */}
        {accessibleTracks.length > 0 && (
          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedTrackId('all')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold transition ${
                selectedTrackId === 'all'
                  ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                  : 'bg-cream-50 text-emerald-950 border-cream-300 hover:bg-cream-100'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>كل المسارات المتاحة ({accessibleLessons.length})</span>
            </button>

            {accessibleTracks.map((tr) => {
              const countInTrack = accessibleLessons.filter(
                (l) => l.track_id === tr.id
              ).length;
              const doneInTrack = accessibleLessons.filter(
                (l) => l.track_id === tr.id && progressMap[l.id]?.is_completed
              ).length;
              const isSelected = selectedTrackId === tr.id;
              const isPublic = tr.visibility === 'public';

              return (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setSelectedTrackId(tr.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-extrabold transition ${
                    isSelected
                      ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                      : 'bg-cream-50 text-emerald-950 border-cream-300 hover:bg-cream-100'
                  }`}
                >
                  {isPublic ? (
                    <Globe
                      className={`w-3.5 h-3.5 ${
                        isSelected ? 'text-gold-300' : 'text-emerald-700'
                      }`}
                    />
                  ) : (
                    <Lock
                      className={`w-3.5 h-3.5 ${
                        isSelected ? 'text-gold-300' : 'text-amber-700'
                      }`}
                    />
                  )}
                  <span>{tr.title}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                      isSelected
                        ? 'bg-emerald-900/70 text-gold-300'
                        : 'bg-white border border-cream-300 text-gray-600'
                    }`}
                  >
                    {doneInTrack}/{countInTrack}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {visibleLessons.length === 0 ? (
        <div className="bg-white rounded-2xl border border-cream-300 p-8 text-center text-xs text-gray-500">
          لا توجد دروس منشورة في هذا المسار بعد. سيتم إشعارك فور نشر الدروس من أستاذك.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* قائمة الدروس */}
          <aside className="lg:col-span-4 bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-2">
            <h3 className="text-xs font-extrabold text-gray-500 pb-1 border-b border-cream-200">
              الدروس المتاحة ({visibleLessons.length})
            </h3>
            <div className="space-y-1.5 max-h-[65vh] overflow-y-auto">
              {visibleLessons.map((lesson) => {
                const prog = progressMap[lesson.id];
                const isDone = Boolean(prog?.is_completed);
                const isActive = activeLesson?.id === lesson.id;
                const tr = lesson.track_id ? tracksById[lesson.track_id] : null;
                const sectionBlocks = (lesson.blocks || []).filter(
                  (b) => b.type === 'section_header'
                );
                const doneSections = (
                  halqaSectionProgressMap[lesson.id] || []
                ).filter((sid) =>
                  sectionBlocks.some((sb) => sb.id === sid)
                ).length;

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
                        {lesson.order_index}. {lesson.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {tr && (
                          <span
                            className={`text-[10px] truncate max-w-[180px] ${
                              isActive ? 'text-gold-300' : 'text-emerald-800/80'
                            }`}
                          >
                            {tr.title}
                          </span>
                        )}
                        {sectionBlocks.length > 0 && profile?.halqa_id && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isActive
                                ? 'bg-emerald-900/60 text-emerald-100'
                                : 'bg-white border border-cream-300 text-gray-600'
                            }`}
                          >
                            فقرات الفوج: {doneSections}/{sectionBlocks.length}
                          </span>
                        )}
                        {prog?.quiz_score !== null &&
                          prog?.quiz_score !== undefined && (
                            <span
                              className={`text-[10px] flex items-center gap-0.5 ${
                                isActive ? 'text-gold-300' : 'text-gold-600'
                              }`}
                            >
                              <Award className="w-3 h-3" />
                              <span>{prog.quiz_score}%</span>
                            </span>
                          )}
                      </div>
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
                    {activeLesson.track_id &&
                      tracksById[activeLesson.track_id] && (
                        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cream-100 border border-cream-300 text-[10px] font-extrabold text-emerald-900 mb-1.5">
                          <BookOpen className="w-3 h-3 text-gold-600" />
                          <span>
                            {tracksById[activeLesson.track_id].title}
                          </span>
                        </div>
                      )}
                    <h3 className="text-lg font-extrabold text-emerald-950">
                      {activeLesson.title}
                    </h3>
                    {activeLesson.description && (
                      <p className="text-xs text-gray-600 mt-1">
                        {activeLesson.description}
                      </p>
                    )}
                  </div>

                  {!usingFallback && (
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
                  )}
                </div>

                {statusMsg && (
                  <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 px-4 py-2.5 rounded-xl text-xs font-bold">
                    {statusMsg}
                  </div>
                )}

                {(activeLesson.blocks || []).map((blk) => {
                  const completedIds =
                    halqaSectionProgressMap[activeLesson.id] || [];
                  const isSecDone =
                    blk.type === 'section_header' &&
                    completedIds.includes(blk.id);

                  return (
                    <LessonBlockRenderer
                      key={blk.id}
                      block={blk}
                      isPresentation={false}
                      isSectionCompleted={isSecDone}
                      activeHalqaName={halqaName}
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
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
