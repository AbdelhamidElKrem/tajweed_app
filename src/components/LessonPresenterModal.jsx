import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Maximize2,
  Minimize2,
  Presentation,
  UserCheck,
  X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useClassroomRoster } from '../hooks/useClassroomRoster';
import { useHalqaLessonProgress } from '../hooks/useHalqaLessonProgress';
import LessonBlockRenderer from './blocks/LessonBlockRenderer';

export default function LessonPresenterModal({
  isOpen,
  onClose,
  lesson,
  isMushafOpen = false,
  onOpenMushaf,
  activeStudentId = '',
  onSelectActiveStudent
}) {
  const { isStaff } = useAuth();
  const { halqat, selectedHalqaId, setSelectedHalqaId, filteredStudents } =
    useClassroomRoster(isOpen && isStaff);
  const { completedSectionIds, savingProgress, toggleSectionCompleted } =
    useHalqaLessonProgress(isOpen && isStaff ? selectedHalqaId : '', lesson?.id);

  const containerRef = useRef(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const blocks = lesson?.blocks || [];
  const totalSlides = blocks.length;

  const sectionsMeta = useMemo(() => {
    const list = [];
    blocks.forEach((b, idx) => {
      if (b?.type === 'section_header') {
        list.push({ id: b.id, title: b.title || `فقرة ${list.length + 1}`, slideIndex: idx });
      }
    });
    return list;
  }, [blocks]);

  const activeSection = useMemo(() => {
    let found = null;
    for (let i = 0; i <= slideIndex && i < blocks.length; i++) {
      if (blocks[i]?.type === 'section_header') {
        found = { id: blocks[i].id, title: blocks[i].title || 'فقرة الدرس' };
      }
    }
    return found || (lesson?.id ? { id: `lesson_full_${lesson.id}`, title: lesson.title } : null);
  }, [blocks, slideIndex, lesson?.id, lesson?.title]);

  const activeHalqaName = useMemo(
    () => halqat.find((h) => h.id === selectedHalqaId)?.name || '',
    [halqat, selectedHalqaId]
  );

  useEffect(() => {
    if (isOpen) {
      setSlideIndex(0);
    }
  }, [isOpen, lesson?.id]);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  function goNext() {
    setSlideIndex((prev) => Math.min(totalSlides - 1, prev + 1));
  }

  function goPrev() {
    setSlideIndex((prev) => Math.max(0, prev - 1));
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e) {
      if (isMushafOpen) return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;

      switch (e.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
        case 'PageDown':
          e.preventDefault();
          goNext();
          break;
        case 'ArrowRight':
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault();
          goPrev();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'Escape':
          e.preventDefault();
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
          onClose();
          break;
        default:
          break;
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isMushafOpen, totalSlides, onClose]);

  if (!isOpen || !lesson) return null;

  const progressPct =
    totalSlides > 0 ? Math.round(((slideIndex + 1) / totalSlides) * 100) : 0;
  const activeBlock = blocks[slideIndex];

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-40 bg-cream-50 flex flex-col overflow-hidden"
      style={{
        backgroundImage: 'radial-gradient(#E2D4B7 0.75px, transparent 0.75px)',
        backgroundSize: '24px 24px'
      }}
    >
      {/* شريط التقدم العلوي */}
      <div className="w-full h-1.5 bg-cream-200">
        <div
          className="h-full bg-gradient-to-l from-emerald-800 to-gold-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* الرأس العلوي لوضع العرض + محدد الطالب القارئ وزر المصحف */}
      <header className="bg-white/95 backdrop-blur border-b-2 border-emerald-800/20 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-950 text-gold-400 flex items-center justify-center border border-gold-400/50 shrink-0">
            <Presentation className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-emerald-950">
              {lesson.title}
            </h2>
            <p className="text-[11px] text-gray-500 hidden sm:block">
              وضع العرض التفاعلي للقاعة • استخدم الأسهم (يمين / يسار) للتنقل
            </p>
          </div>
        </div>

        {/* شريط اختيار الطالب القارئ وفتح المصحف فوق الشريحة */}
        {isStaff && (
          <div className="flex flex-wrap items-center gap-1.5 bg-cream-100 px-2.5 py-1.5 rounded-xl border border-cream-300 text-xs">
            <UserCheck className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
            <select
              value={selectedHalqaId}
              onChange={(e) => setSelectedHalqaId(e.target.value)}
              className="bg-white border border-cream-300 rounded-lg px-2 py-1 font-bold text-emerald-950 outline-none"
            >
              <option value="all">كل الأفواج</option>
              {halqat.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>

            <select
              value={activeStudentId}
              onChange={(e) =>
                onSelectActiveStudent && onSelectActiveStudent(e.target.value)
              }
              className="bg-white border border-emerald-800/30 rounded-lg px-2 py-1 font-bold text-emerald-950 outline-none"
            >
              <option value="">بدون طالب — وضع الشرح العام</option>
              {filteredStudents.map((st) => (
                <option key={st.id} value={st.id}>
                  القارئ: {st.full_name}
                </option>
              ))}
            </select>

            {onOpenMushaf && (
              <button
                type="button"
                onClick={onOpenMushaf}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-gold-300 font-bold shadow-sm transition"
                title="فتح المصحف المنبثق فوق الشريحة لتسجيل التلاوة"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>المصحف والتصحيح</span>
              </button>
            )}

            {selectedHalqaId !== 'all' && activeSection && (
              <button
                type="button"
                disabled={savingProgress}
                onClick={() => toggleSectionCompleted(activeSection.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-extrabold border transition ${
                  completedSectionIds.includes(activeSection.id)
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-gold-400 hover:bg-gold-500 text-emerald-950 border-gold-500'
                }`}
                title={`تحديد «${activeSection.title}» كمشروحة للفوج (${activeHalqaName})`}
              >
                {completedSectionIds.includes(activeSection.id) ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>مشروحة لـ {activeHalqaName} ✓</span>
                  </>
                ) : (
                  <>
                    <Circle className="w-3.5 h-3.5" />
                    <span>تحديد كمشروحة للفوج ✓</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-xl bg-cream-100 border border-gold-400/50 text-xs font-extrabold text-emerald-950">
            شريحة {totalSlides > 0 ? slideIndex + 1 : 0} من {totalSlides}
          </span>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold transition"
            title="ملء الشاشة (F)"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen?.().catch(() => {});
              }
              onClose();
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold transition"
            title="إغلاق وضع العرض (Esc)"
          >
            <X className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>
      </header>

      {/* مساحة الشريحة النشطة */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center">
        {sectionsMeta.length > 0 && (
          <div className="w-full max-w-5xl mb-4 flex flex-wrap items-center gap-1.5 bg-white/90 border border-cream-300 rounded-2xl px-3 py-2 text-xs">
            <span className="font-extrabold text-emerald-950 ml-1">فقرات الدرس:</span>
            {sectionsMeta.map((sec) => {
              const isCur = activeSection?.id === sec.id;
              const isDone = completedSectionIds.includes(sec.id);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSlideIndex(sec.slideIndex)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-bold border transition ${
                    isCur
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : isDone
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                        : 'bg-cream-50 text-gray-700 border-cream-300 hover:bg-cream-100'
                  }`}
                >
                  {isDone && <CheckCircle2 className="w-3 h-3 text-gold-400" />}
                  <span>{sec.title}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="w-full max-w-5xl my-auto">
          {activeBlock ? (
            <LessonBlockRenderer
              key={activeBlock.id || slideIndex}
              block={activeBlock}
              isPresentation={true}
              isSectionCompleted={
                activeBlock.type === 'section_header' &&
                completedSectionIds.includes(activeBlock.id)
              }
              activeHalqaName={activeHalqaName}
              onToggleSectionCompleted={
                selectedHalqaId !== 'all' ? toggleSectionCompleted : undefined
              }
            />
          ) : (
            <div className="bg-white rounded-3xl border border-cream-300 p-10 text-center text-sm text-gray-500">
              لا توجد قوالب مضافة لهذا الدرس بعد.
            </div>
          )}
        </div>
      </main>

      {/* شريط التنقل السفلي */}
      <footer className="bg-white/95 backdrop-blur border-t border-cream-300 px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={goPrev}
          disabled={slideIndex === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 disabled:opacity-40 text-emerald-950 text-xs sm:text-sm font-extrabold border border-cream-300 transition"
        >
          <ChevronRight className="w-4 h-4" />
          <span>الشريحة السابقة</span>
        </button>

        <div className="hidden sm:flex items-center gap-1.5">
          {blocks.map((b, idx) => (
            <button
              key={b.id || idx}
              type="button"
              onClick={() => setSlideIndex(idx)}
              className={`h-2.5 rounded-full transition-all ${
                idx === slideIndex
                  ? 'w-7 bg-emerald-800'
                  : 'w-2.5 bg-cream-300 hover:bg-gold-400'
              }`}
              title={`شريحة ${idx + 1}`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goNext}
          disabled={slideIndex >= totalSlides - 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white text-xs sm:text-sm font-extrabold shadow transition"
        >
          <span>الشريحة التالية</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}
