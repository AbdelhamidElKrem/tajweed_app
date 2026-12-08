import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Highlighter,
  MessageSquarePlus,
  MessageSquareText,
  PenTool,
  Trash2,
  Underline,
  Undo2,
  UserCheck,
  Volume2,
  X
} from 'lucide-react';
import {
  getAllSurahs,
  getAyahWords,
  getHizbStartPages,
  getMushafPageContent,
  isAyahNumberToken
} from '../utils/warshHelper';
import { getRuleByCategory } from '../data/tajweedRules';
import { useAuth } from '../contexts/AuthContext';
import { useClassroomRoster } from '../hooks/useClassroomRoster';
import { useTajweedTags } from '../hooks/useTajweedTags';
import { supabase } from '../lib/supabase';
import SurahAudioPlayer from './SurahAudioPlayer';
import AyahNotePopover from './AyahNotePopover';
import TagManagerBar from './TagManagerBar';

const HIGHLIGHT_COLORS = [
  { id: 'yellow', label: 'أصفر', hex: '#FACC15', bg: 'rgba(250, 204, 21, 0.38)' },
  { id: 'green', label: 'أخضر', hex: '#10B981', bg: 'rgba(16, 185, 129, 0.28)' },
  { id: 'red', label: 'أحمر', hex: '#EF4444', bg: 'rgba(239, 68, 68, 0.25)' }
];

const UNDERLINE_COLORS = [
  { id: 'u_green', label: 'أخضر', hex: '#059669' },
  { id: 'u_gold', label: 'ذهبي', hex: '#D4AF37' },
  { id: 'u_red', label: 'أحمر', hex: '#DC2626' }
];

const PEN_COLORS = [
  { id: 'p_red', label: 'أحمر', hex: '#DC2626' },
  { id: 'p_emerald', label: 'أخضر', hex: '#065F46' },
  { id: 'p_gold', label: 'ذهبي', hex: '#D4AF37' },
  { id: 'p_blue', label: 'أزرق', hex: '#2563EB' }
];

export default function FloatingMushafDrawer({
  isOpen,
  onOpenChange,
  activeStudentId = '',
  onSelectActiveStudent,
  isScreenShareMode = false,
  hideFloatingButton = false
}) {
  const { user, isStaff } = useAuth();
  const effectiveStudentId = isScreenShareMode ? '' : activeStudentId;
  const { halqat, selectedHalqaId, setSelectedHalqaId, filteredStudents } =
    useClassroomRoster(isOpen && isStaff);
  const {
    customTags,
    lessons: tagLessons,
    addCustomTag,
    deleteCustomTag,
    getTagsForLesson
  } = useTajweedTags();

  const sheetRef = useRef(null);

  const [pageNumber, setPageNumber] = useState(1);
  const [toolMode, setToolMode] = useState('audio'); // 'audio' | 'highlight' | 'underline' | 'pen' | 'comment' | 'eraser'
  const [highlightColor, setHighlightColor] = useState('yellow');
  const [underlineColor, setUnderlineColor] = useState('u_green');
  const [penColor, setPenColor] = useState('#DC2626');

  // تصحيح الطالب الفردي في Supabase مباشرة من البوب أب
  const [selectedRuleId, setSelectedRuleId] = useState('ghunnah');
  const [lessonTagFilter, setLessonTagFilter] = useState('');
  const [studentCorrectionNote, setStudentCorrectionNote] = useState('');
  const [studentCorrections, setStudentCorrections] = useState([]);
  const [savingStatus, setSavingStatus] = useState('');

  const activeTags = useMemo(
    () => getTagsForLesson(lessonTagFilter),
    [getTagsForLesson, lessonTagFilter]
  );

  // التظليل والتسطير المؤقت للسبورة (في وضع الشرح العام)
  const [wordMarksByPage, setWordMarksByPage] = useState({});

  // الرسم الحر بالقلم
  const [penStrokesByPage, setPenStrokesByPage] = useState({});
  const [currentStroke, setCurrentStroke] = useState(null);
  const isDrawingRef = useRef(false);

  // تشغيل الآية بالنقر
  const [activeAyah, setActiveAyah] = useState(null);

  // التعليقات المنبثقة فوق الآيات
  const [ayahNotes, setAyahNotes] = useState([]);
  const [editingNoteTarget, setEditingNoteTarget] = useState(null);

  const surahs = useMemo(() => getAllSurahs(), []);
  const hizbStartPages = useMemo(() => getHizbStartPages(), []);
  const pageData = useMemo(() => getMushafPageContent(pageNumber), [pageNumber]);

  const juzNumber = pageData.jozz || Math.ceil(pageData.hizb / 2);

  const activeStudent = useMemo(
    () =>
      effectiveStudentId
        ? filteredStudents.find((s) => s.id === effectiveStudentId) || null
        : null,
    [filteredStudents, effectiveStudentId]
  );

  // جلب تصحيحات الطالب المختار
  useEffect(() => {
    if (!isOpen || !supabase || !isStaff || !effectiveStudentId) {
      setStudentCorrections([]);
      return;
    }

    supabase
      .from('student_corrections')
      .select('*')
      .eq('student_id', effectiveStudentId)
      .then(({ data, error }) => {
        if (!error && data) {
          setStudentCorrections(data);
        }
      });
  }, [isOpen, isStaff, effectiveStudentId]);

  const studentCorrectionMap = useMemo(() => {
    const map = {};
    studentCorrections.forEach((c) => {
      const indices = Array.isArray(c.word_indices) ? c.word_indices : [];
      indices.forEach((wIdx) => {
        map[`${c.surah_number}:${c.ayah_number}:${wIdx}`] = c;
      });
    });
    return map;
  }, [studentCorrections]);

  const pageAyahList = useMemo(() => {
    const list = [];
    pageData.sections.forEach((sec) => {
      sec.ayahs.forEach((a) => {
        list.push({ surahNumber: sec.surahNumber, ayahNumber: a.ayah });
      });
    });
    return list;
  }, [pageData]);

  useEffect(() => {
    if (!isOpen || !supabase || !user) return;
    const surahNums = pageData.sections.map((s) => s.surahNumber);
    if (surahNums.length === 0) return;

    supabase
      .from('ayah_notes')
      .select('*')
      .in('surah_number', surahNums)
      .then(({ data, error }) => {
        if (!error && data) {
          setAyahNotes(data);
        }
      });
  }, [isOpen, pageNumber, pageData.sections, user]);

  function goToPage(p) {
    const clamped = Math.max(1, Math.min(604, Number(p) || 1));
    setPageNumber(clamped);
  }

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e) {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPage(pageNumber + 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPage(pageNumber - 1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (editingNoteTarget) setEditingNoteTarget(null);
        else onOpenChange(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pageNumber, editingNoteTarget, onOpenChange]);

  function triggerPlayAyah(surahNum, ayahNum) {
    setActiveAyah({
      surahNumber: surahNum,
      ayahNumber: ayahNum,
      triggerId: Date.now()
    });
  }

  function handlePageAyahEnded() {
    if (!activeAyah || pageAyahList.length === 0) return;
    const idx = pageAyahList.findIndex(
      (item) =>
        item.surahNumber === activeAyah.surahNumber &&
        item.ayahNumber === activeAyah.ayahNumber
    );
    if (idx >= 0 && idx < pageAyahList.length - 1) {
      const next = pageAyahList[idx + 1];
      triggerPlayAyah(next.surahNumber, next.ayahNumber);
    }
  }

  async function saveStudentWordCorrection(tok) {
    if (!supabase || !user || !activeStudentId) return;
    const rule = getRuleByCategory(selectedRuleId, customTags);
    setSavingStatus('جارٍ الحفظ...');

    const { data, error } = await supabase
      .from('student_corrections')
      .insert({
        student_id: activeStudentId,
        teacher_id: user.id,
        surah_number: tok.surahNumber,
        ayah_number: tok.ayah,
        word_indices: [tok.wordIndex],
        rule_category: rule.label,
        highlight_color: rule.color,
        teacher_note: studentCorrectionNote.trim()
      })
      .select()
      .single();

    if (error) {
      setSavingStatus(`تعذر الحفظ: ${error.message}`);
      return;
    }

    if (data) {
      setStudentCorrections((prev) => [...prev, data]);
      setStudentCorrectionNote('');
      setSavingStatus(`تم حفظ (${rule.shortLabel}) في سجل الطالب ✓`);
      setTimeout(() => setSavingStatus(''), 2500);
    }
  }

  function handleWordInteraction(tok) {
    const surahObj = pageData.sections.find(
      (s) => s.surahNumber === tok.surahNumber
    );

    if (toolMode === 'comment') {
      const existing = ayahNotes.find(
        (n) =>
          Number(n.surah_number) === tok.surahNumber &&
          Number(n.ayah_number) === tok.ayah
      );
      setEditingNoteTarget({
        surahNumber: tok.surahNumber,
        surahName: surahObj?.surahName || '',
        ayahNumber: tok.ayah,
        existingNote: existing || null
      });
      return;
    }

    // إذا كان هناك طالب قارئ محدد وكانت الأداة تظليلاً أو تسطيراً، يحفظ مباشرة في سجل الطالب
    if (
      isStaff &&
      effectiveStudentId &&
      (toolMode === 'highlight' || toolMode === 'underline')
    ) {
      saveStudentWordCorrection(tok);
      return;
    }

    if (toolMode === 'audio') {
      triggerPlayAyah(tok.surahNumber, tok.ayah);
      return;
    }

    if (toolMode === 'eraser') {
      setWordMarksByPage((prev) => {
        const pageMap = { ...(prev[pageNumber] || {}) };
        delete pageMap[tok.wordId];
        return { ...prev, [pageNumber]: pageMap };
      });
      return;
    }

    if (toolMode === 'highlight') {
      setWordMarksByPage((prev) => {
        const pageMap = { ...(prev[pageNumber] || {}) };
        const curr = pageMap[tok.wordId];
        if (curr?.type === 'highlight' && curr.color === highlightColor) {
          delete pageMap[tok.wordId];
        } else {
          pageMap[tok.wordId] = { type: 'highlight', color: highlightColor };
        }
        return { ...prev, [pageNumber]: pageMap };
      });
      return;
    }

    if (toolMode === 'underline') {
      setWordMarksByPage((prev) => {
        const pageMap = { ...(prev[pageNumber] || {}) };
        const curr = pageMap[tok.wordId];
        if (curr?.type === 'underline' && curr.color === underlineColor) {
          delete pageMap[tok.wordId];
        } else {
          pageMap[tok.wordId] = { type: 'underline', color: underlineColor };
        }
        return { ...prev, [pageNumber]: pageMap };
      });
    }
  }

  function getRelativePoint(e) {
    const rect = sheetRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = Math.max(0, Math.min(1000, ((e.clientX - rect.left) / rect.width) * 1000));
    const y = Math.max(0, Math.min(1400, ((e.clientY - rect.top) / rect.height) * 1400));
    return { x: Math.round(x), y: Math.round(y) };
  }

  function handlePenDown(e) {
    if (toolMode !== 'pen') return;
    isDrawingRef.current = true;
    const pt = getRelativePoint(e);
    setCurrentStroke({ color: penColor, points: [pt] });
  }

  function handlePenMove(e) {
    if (!isDrawingRef.current || toolMode !== 'pen') return;
    const pt = getRelativePoint(e);
    setCurrentStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, pt] } : null
    );
  }

  function handlePenUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (currentStroke && currentStroke.points.length > 1) {
      setPenStrokesByPage((prev) => ({
        ...prev,
        [pageNumber]: [...(prev[pageNumber] || []), currentStroke]
      }));
    }
    setCurrentStroke(null);
  }

  function undoPenStroke() {
    setPenStrokesByPage((prev) => {
      const list = prev[pageNumber] || [];
      return { ...prev, [pageNumber]: list.slice(0, -1) };
    });
  }

  function clearWhiteboard() {
    setWordMarksByPage((prev) => ({ ...prev, [pageNumber]: {} }));
    setPenStrokesByPage((prev) => ({ ...prev, [pageNumber]: [] }));
  }

  async function handleSaveAyahNote(noteText, isPublic) {
    if (!supabase || !user || !editingNoteTarget) return;
    const { surahNumber, ayahNumber, existingNote } = editingNoteTarget;

    if (existingNote) {
      const { data, error } = await supabase
        .from('ayah_notes')
        .update({ note_text: noteText, is_public_to_students: isPublic })
        .eq('id', existingNote.id)
        .select()
        .single();
      if (!error && data) {
        setAyahNotes((prev) => prev.map((n) => (n.id === data.id ? data : n)));
      }
    } else {
      const { data, error } = await supabase
        .from('ayah_notes')
        .insert({
          teacher_id: user.id,
          surah_number: surahNumber,
          ayah_number: ayahNumber,
          note_text: noteText,
          is_public_to_students: isPublic
        })
        .select()
        .single();
      if (!error && data) {
        setAyahNotes((prev) => [...prev, data]);
      }
    }
    setEditingNoteTarget(null);
  }

  async function handleDeleteAyahNote(noteId) {
    if (!supabase) return;
    const { error } = await supabase.from('ayah_notes').delete().eq('id', noteId);
    if (!error) {
      setAyahNotes((prev) => prev.filter((n) => n.id !== noteId));
      setEditingNoteTarget(null);
    }
  }

  const pageMarks = wordMarksByPage[pageNumber] || {};
  const pageStrokes = penStrokesByPage[pageNumber] || [];

  function renderToken(tok) {
    const isPlayingThisAyah =
      activeAyah &&
      activeAyah.surahNumber === tok.surahNumber &&
      activeAyah.ayahNumber === tok.ayah;

    if (tok.type === 'ayahNumGlyph') {
      const noteForAyah = ayahNotes.find(
        (n) =>
          Number(n.surah_number) === tok.surahNumber &&
          Number(n.ayah_number) === tok.ayah
      );
      const surahObj = pageData.sections.find(
        (s) => s.surahNumber === tok.surahNumber
      );

      return (
        <span
          key={tok.wordId}
          className="inline-flex items-center gap-0.5 align-middle mx-0.5"
        >
          <button
            type="button"
            onClick={() => triggerPlayAyah(tok.surahNumber, tok.ayah)}
            className={`px-1 rounded-full transition cursor-pointer ${
              isPlayingThisAyah
                ? 'bg-gold-400 text-emerald-950 font-bold ring-2 ring-gold-500'
                : 'text-emerald-900 hover:text-gold-600 hover:bg-gold-400/20'
            }`}
          >
            {tok.word}
          </button>
          {noteForAyah && (
            <button
              type="button"
              onClick={() =>
                setEditingNoteTarget({
                  surahNumber: tok.surahNumber,
                  surahName: surahObj?.surahName || '',
                  ayahNumber: tok.ayah,
                  existingNote: noteForAyah
                })
              }
              title="عرض تعليق الأستاذ على الآية"
              className="w-5 h-5 rounded-full bg-amber-100 border border-gold-500 text-amber-800 inline-flex items-center justify-center hover:bg-gold-400 hover:text-emerald-950 transition font-sans"
            >
              <MessageSquareText className="w-3 h-3" />
            </button>
          )}
        </span>
      );
    }

    // الأولوية لعرض تصحيح الطالب المحفوظ في Supabase إذا كان محدداً
    const savedCorrection = effectiveStudentId
      ? studentCorrectionMap[tok.wordId]
      : null;
    const mark = pageMarks[tok.wordId];

    let markStyle;
    if (savedCorrection) {
      const ruleInfo = getRuleByCategory(savedCorrection.rule_category, customTags);
      markStyle = {
        backgroundColor: savedCorrection.is_resolved
          ? 'rgba(16, 185, 129, 0.14)'
          : ruleInfo.bgLight,
        borderBottom: `3px solid ${
          savedCorrection.is_resolved
            ? '#10B981'
            : savedCorrection.highlight_color || ruleInfo.color
        }`
      };
    } else if (mark?.type === 'highlight') {
      const c = HIGHLIGHT_COLORS.find((x) => x.id === mark.color);
      if (c) {
        markStyle = {
          backgroundColor: c.bg,
          borderBottom: `3px solid ${c.hex}`
        };
      }
    } else if (mark?.type === 'underline') {
      const u = UNDERLINE_COLORS.find((x) => x.id === mark.color);
      if (u) {
        markStyle = {
          borderBottom: `4px solid ${u.hex}`,
          paddingBottom: '1px'
        };
      }
    }

    return (
      <span
        key={tok.wordId}
        onClick={() => handleWordInteraction(tok)}
        style={markStyle}
        className={`mushaf-word cursor-pointer transition ${
          isPlayingThisAyah ? 'bg-amber-100/70' : 'hover:bg-cream-200/70'
        }`}
      >
        {tok.word}
      </span>
    );
  }

  return (
    <>
      {!hideFloatingButton && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 flex items-center gap-2 bg-gradient-to-l from-emerald-950 via-emerald-800 to-emerald-950 text-white px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full shadow-2xl border-2 border-gold-400 hover:scale-105 active:scale-95 transition-all cursor-pointer print:hidden"
          title="فتح المصحف الكامل (604 صفحة) والتلاوة الصوتية"
        >
          <BookOpen className="w-5 h-5 text-gold-400 shrink-0" />
          <span className="text-xs sm:text-sm font-extrabold text-gold-300 hidden sm:inline">
            المصحف الكامل (604 صفحة) والتلاوة
          </span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 print:hidden">
          <div className="bg-cream-50 rounded-3xl border-2 border-emerald-800 w-full max-w-6xl h-[94vh] flex flex-col overflow-hidden shadow-2xl">
            {/* 1. الشريط العلوي + محدد الفوج والطالب القارئ */}
            <div className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white px-4 py-2.5 border-b-2 border-gold-400/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-gold-400 shrink-0" />
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-gold-300">
                    مصحف المدينة برواية ورش — ضبط مجمع الملك فهد
                  </h3>
                  <p className="text-[11px] text-emerald-100/80">
                    {pageData.primarySurahName} • الجزء {juzNumber} • الحزب{' '}
                    {pageData.hizb} • صفحة {pageData.page} من 604
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {isStaff && !isScreenShareMode && (
                  <>
                    <select
                      value={selectedHalqaId}
                      onChange={(e) => setSelectedHalqaId(e.target.value)}
                      className="bg-emerald-900 text-emerald-100 border border-gold-400/40 rounded-xl px-2 py-1.5 font-bold outline-none cursor-pointer"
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
                      onChange={(e) => {
                        const val = e.target.value;
                        onSelectActiveStudent && onSelectActiveStudent(val);
                        if (val && toolMode === 'audio') {
                          setToolMode('highlight');
                        }
                      }}
                      className="bg-gold-400 text-emerald-950 border border-gold-300 rounded-xl px-2.5 py-1.5 font-extrabold outline-none cursor-pointer"
                    >
                      <option value="">بدون طالب — وضع الشرح العام</option>
                      {filteredStudents.map((st) => (
                        <option key={st.id} value={st.id}>
                          القارئ: {st.full_name}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                <select
                  value={pageData.primarySurahNumber}
                  onChange={(e) => {
                    const s = surahs.find(
                      (item) => item.number === Number(e.target.value)
                    );
                    if (s?.startPage) goToPage(s.startPage);
                  }}
                  className="bg-emerald-950 text-gold-200 border border-gold-400/40 rounded-xl px-2.5 py-1.5 font-bold outline-none cursor-pointer"
                >
                  {surahs.map((s) => (
                    <option key={s.number} value={s.number}>
                      {String(s.number).padStart(3, '0')} — {s.name}
                    </option>
                  ))}
                </select>

                <select
                  value={pageData.hizb}
                  onChange={(e) => {
                    const target = hizbStartPages[e.target.value];
                    if (target) goToPage(target);
                  }}
                  className="bg-emerald-950 text-gold-200 border border-gold-400/40 rounded-xl px-2.5 py-1.5 font-bold outline-none cursor-pointer"
                >
                  {Array.from({ length: 60 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>
                      الحزب {h}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="p-1.5 rounded-xl bg-rose-900/70 hover:bg-rose-800 text-white transition"
                  title="إغلاق (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* شريط الحفظ الفردي النشط عند اختيار طالب قارئ */}
            {isStaff && !isScreenShareMode && activeStudent && (
              <div className="bg-amber-50 border-b border-gold-400/60 px-4 py-2.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-extrabold text-emerald-950">
                      <UserCheck className="w-4 h-4 text-emerald-800" />
                      <span>تصحيح مباشر للطالب: {activeStudent.full_name}</span>
                    </span>

                    <input
                      type="text"
                      value={studentCorrectionNote}
                      onChange={(e) => setStudentCorrectionNote(e.target.value)}
                      placeholder="ملاحظة قصيرة تُحفظ مع الكلمة (اختياري)..."
                      className="w-56 px-2.5 py-1 rounded-lg border border-cream-300 bg-white text-xs"
                    />
                  </div>

                  <div className="text-[11px] font-bold text-emerald-900">
                    {savingStatus ||
                      'انقر على أي كلمة بأداة التظليل أو التسطير للحفظ في سجل الطالب'}
                  </div>
                </div>

                <TagManagerBar
                  tags={activeTags}
                  lessons={tagLessons}
                  selectedRuleId={selectedRuleId}
                  onSelectRule={setSelectedRuleId}
                  activeLessonFilter={lessonTagFilter}
                  onChangeLessonFilter={setLessonTagFilter}
                  onAddTag={addCustomTag}
                  onDeleteTag={deleteCustomTag}
                />
              </div>
            )}

            {/* 2. مشغل التلاوة المدمج */}
            <div className="px-3 sm:px-4 pt-2 bg-emerald-950/95 pb-2 border-b border-gold-400/20">
              <SurahAudioPlayer
                surahNumber={pageData.primarySurahNumber}
                surahName={pageData.primarySurahName}
                activeAyah={activeAyah}
                onAyahEnded={handlePageAyahEnded}
                onClearActiveAyah={() => setActiveAyah(null)}
              />
            </div>

            {/* 3. شريط تقليب الصفحات وأدوات السبورة */}
            <div className="bg-white px-3 sm:px-4 py-2 border-b border-cream-300 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1 bg-cream-100 p-1 rounded-xl border border-cream-300">
                  <button
                    type="button"
                    onClick={() => goToPage(pageNumber - 1)}
                    disabled={pageNumber <= 1}
                    className="px-2 py-1 rounded-lg bg-white hover:bg-emerald-50 disabled:opacity-40 text-emerald-950 font-bold border border-cream-300"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1 px-1.5 font-bold text-emerald-950">
                    <input
                      type="number"
                      min={1}
                      max={604}
                      value={pageNumber}
                      onChange={(e) => goToPage(e.target.value)}
                      className="w-12 text-center bg-white border border-cream-300 rounded-lg py-0.5 font-bold text-emerald-900"
                    />
                    <span>/ 604</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToPage(pageNumber + 1)}
                    disabled={pageNumber >= 604}
                    className="px-2 py-1 rounded-lg bg-white hover:bg-emerald-50 disabled:opacity-40 text-emerald-950 font-bold border border-cream-300"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 bg-cream-100 p-1 rounded-xl border border-cream-300">
                <button
                  type="button"
                  onClick={() => setToolMode('audio')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition ${
                    toolMode === 'audio'
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'bg-white text-gray-800 border-cream-300'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>استماع</span>
                </button>

                <button
                  type="button"
                  onClick={() => setToolMode('highlight')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition ${
                    toolMode === 'highlight'
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'bg-white text-gray-800 border-cream-300'
                  }`}
                >
                  <Highlighter className="w-3.5 h-3.5" />
                  <span>تظليل</span>
                </button>

                <button
                  type="button"
                  onClick={() => setToolMode('underline')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition ${
                    toolMode === 'underline'
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'bg-white text-gray-800 border-cream-300'
                  }`}
                >
                  <Underline className="w-3.5 h-3.5" />
                  <span>تسطير</span>
                </button>

                <button
                  type="button"
                  onClick={() => setToolMode('pen')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition ${
                    toolMode === 'pen'
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'bg-white text-gray-800 border-cream-300'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>قلم حر</span>
                </button>

                {isStaff && (
                  <button
                    type="button"
                    onClick={() => setToolMode('comment')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition ${
                      toolMode === 'comment'
                        ? 'bg-gold-400 text-emerald-950 border-gold-500'
                        : 'bg-white text-gray-800 border-cream-300'
                    }`}
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>تعليق</span>
                  </button>
                )}

                {toolMode === 'highlight' && !effectiveStudentId && (
                  <div className="flex items-center gap-1 px-1 border-r border-cream-300">
                    {HIGHLIGHT_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setHighlightColor(c.id)}
                        className={`w-5 h-5 rounded-full border-2 ${
                          highlightColor === c.id
                            ? 'border-emerald-950 scale-110'
                            : 'border-white'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.label}
                      />
                    ))}
                  </div>
                )}

                {toolMode === 'underline' && !effectiveStudentId && (
                  <div className="flex items-center gap-1 px-1 border-r border-cream-300">
                    {UNDERLINE_COLORS.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setUnderlineColor(u.id)}
                        className={`w-5 h-5 rounded-full border-2 ${
                          underlineColor === u.id
                            ? 'border-emerald-950 scale-110'
                            : 'border-white'
                        }`}
                        style={{ backgroundColor: u.hex }}
                        title={u.label}
                      />
                    ))}
                  </div>
                )}

                {toolMode === 'pen' && (
                  <div className="flex items-center gap-1 px-1 border-r border-cream-300">
                    {PEN_COLORS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPenColor(p.hex)}
                        className={`w-5 h-5 rounded-full border-2 ${
                          penColor === p.hex
                            ? 'border-emerald-950 scale-110'
                            : 'border-white'
                        }`}
                        style={{ backgroundColor: p.hex }}
                        title={p.label}
                      />
                    ))}
                    <button
                      type="button"
                      onClick={undoPenStroke}
                      className="p-1 rounded-lg bg-white border border-cream-300 text-gray-700 hover:bg-cream-50"
                      title="تراجع"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setToolMode('eraser')}
                  className={`p-1.5 rounded-lg border ${
                    toolMode === 'eraser'
                      ? 'bg-emerald-900 text-white border-emerald-900'
                      : 'bg-white text-gray-700 border-cream-300'
                  }`}
                  title="ممحاة الكلمات"
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={clearWhiteboard}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold border border-rose-200"
                  title="مسح السبورة"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>مسح</span>
                </button>
              </div>
            </div>

            {/* 4. إطار صفحة مصحف المدينة المتوازن */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-cream-100/70">
              <div
                ref={sheetRef}
                className="relative max-w-[680px] w-full mx-auto mushaf-page-frame rounded-3xl px-6 py-8 space-y-5 select-none"
              >
                {/* طبقة القلم الحر SVG */}
                <svg
                  viewBox="0 0 1000 1400"
                  preserveAspectRatio="none"
                  onPointerDown={handlePenDown}
                  onPointerMove={handlePenMove}
                  onPointerUp={handlePenUp}
                  onPointerLeave={handlePenUp}
                  className={`absolute inset-0 w-full h-full z-20 rounded-3xl ${
                    toolMode === 'pen'
                      ? 'pointer-events-auto cursor-crosshair touch-none'
                      : 'pointer-events-none'
                  }`}
                >
                  {[...pageStrokes, ...(currentStroke ? [currentStroke] : [])].map(
                    (stroke, idx) => {
                      const d = stroke.points
                        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
                        .join(' ');
                      return (
                        <path
                          key={idx}
                          d={d}
                          fill="none"
                          stroke={stroke.color}
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.88"
                        />
                      );
                    }
                  )}
                </svg>

                {/* ترويسة الصفحة */}
                <div className="flex items-center justify-between text-xs font-extrabold text-emerald-900 border-b-2 border-gold-400/60 pb-2.5">
                  <span>{pageData.primarySurahName}</span>
                  <span className="px-3 py-0.5 rounded-full bg-cream-100 border border-gold-400/50 text-emerald-950">
                    مصحف المدينة برواية ورش
                  </span>
                  <span>
                    الجزء {juzNumber} • الحزب {pageData.hizb}
                  </span>
                </div>

                {/* جسم الصفحة المتصل بالترتيب المتسلسل الصحيح */}
                <div className="space-y-6 py-2">
                  {pageData.sections.map((sec) => (
                    <div key={sec.surahNumber} className="space-y-4">
                      {sec.startsOnThisPage && (
                        <div className="text-center space-y-2 py-3 bg-gradient-to-l from-cream-100 via-cream-50 to-cream-100 rounded-2xl border-2 border-gold-400/60 shadow-sm">
                          <div className="mushaf-text text-2xl sm:text-3xl font-bold text-emerald-950">
                            سُورَةُ {sec.surahName}
                          </div>
                          {sec.surahNumber !== 1 && sec.surahNumber !== 9 && (
                            <div className="mushaf-text text-xl sm:text-2xl text-emerald-900">
                              بِسْمِ اِ۬للَّهِ اِ۬لرَّحْمَٰنِ اِ۬لرَّحِيمِ
                            </div>
                          )}
                        </div>
                      )}

                      <div
                        className={`${
                          pageData.page <= 2 || sec.surahNumber === 1
                            ? 'mushaf-page-body-center max-w-xl mx-auto p-5 rounded-3xl border-2 border-gold-400/50 bg-cream-50/40'
                            : 'mushaf-page-body'
                        } text-gray-900`}
                      >
                        {sec.ayahs.map((ayahObj) => {
                          const words = getAyahWords(ayahObj.text);
                          return (
                            <span key={`${sec.surahNumber}-${ayahObj.ayah}`}>
                              {words.map((word, wIdx) => (
                                <span key={`${sec.surahNumber}:${ayahObj.ayah}:${wIdx}`}>
                                  {renderToken({
                                    type: isAyahNumberToken(word)
                                      ? 'ayahNumGlyph'
                                      : 'word',
                                    surahNumber: sec.surahNumber,
                                    ayah: ayahObj.ayah,
                                    wordIndex: wIdx,
                                    word,
                                    wordId: `${sec.surahNumber}:${ayahObj.ayah}:${wIdx}`
                                  })}{' '}
                                </span>
                              ))}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* تذييل الصفحة */}
                <div className="pt-3 border-t-2 border-gold-400/50 flex items-center justify-center">
                  <span className="px-4 py-1 rounded-full bg-cream-100 border border-gold-400/60 text-xs font-extrabold text-emerald-950">
                    صفحة {pageData.page} من 604
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingNoteTarget && (
        <AyahNotePopover
          surahName={editingNoteTarget.surahName}
          ayahNumber={editingNoteTarget.ayahNumber}
          existingNote={editingNoteTarget.existingNote}
          isStaff={isStaff}
          onSave={handleSaveAyahNote}
          onDelete={handleDeleteAyahNote}
          onClose={() => setEditingNoteTarget(null)}
        />
      )}
    </>
  );
}
