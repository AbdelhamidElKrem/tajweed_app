import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  FolderPlus,
  Highlighter,
  MessageSquarePlus,
  Plus,
  Trash2,
  UserCheck,
  Users
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTajweedTags } from '../hooks/useTajweedTags';
import { supabase } from '../lib/supabase';
import warshQuran from '../data/warsh_quran.json';
import { getRuleByCategory } from '../data/tajweedRules';
import WarshMushafViewer from './WarshMushafViewer';
import SurahAudioPlayer from './SurahAudioPlayer';
import MushafPdfModal from './MushafPdfModal';
import TagManagerBar from './TagManagerBar';
import SendMessagePopover from './SendMessagePopover';

export default function TeacherLiveClassroom({ isScreenShareMode = false }) {
  const { user } = useAuth();
  const {
    allTags,
    customTags,
    lessons: tagLessons,
    addCustomTag,
    deleteCustomTag,
    getTagsForLesson
  } = useTajweedTags();

  const [halqat, setHalqat] = useState([]);
  const [selectedHalqaId, setSelectedHalqaId] = useState('all');
  const [newHalqaName, setNewHalqaName] = useState('');
  const [showNewHalqa, setShowNewHalqa] = useState(false);

  const [students, setStudents] = useState([]);
  const [activeStudentId, setActiveStudentId] = useState('');
  const [assignStudentId, setAssignStudentId] = useState('');

  const [surahNumber, setSurahNumber] = useState(1);
  const [corrections, setCorrections] = useState([]);

  // حالة التحديد الحي للكلمات
  const [selectedAyah, setSelectedAyah] = useState(null);
  const [selectedWordIndices, setSelectedWordIndices] = useState([]);
  const [selectedRuleId, setSelectedRuleId] = useState('ghunnah');
  const [lessonTagFilter, setLessonTagFilter] = useState('');
  const [correctionFilter, setCorrectionFilter] = useState('all'); // 'all' | 'active' | 'resolved'
  const [teacherNote, setTeacherNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const [focusedAyah, setFocusedAyah] = useState(null);
  const [playingAyah, setPlayingAyah] = useState(null);
  const [isPdfOpen, setIsPdfOpen] = useState(false);
  const [isMsgPopoverOpen, setIsMsgPopoverOpen] = useState(false);

  const currentSurah = useMemo(
    () => warshQuran.surahs.find((s) => s.number === surahNumber) || warshQuran.surahs[0],
    [surahNumber]
  );

  // تحميل الحلقات والطلاب
  async function loadHalqatAndStudents() {
    if (!supabase) return;

    const [{ data: halqaRows }, { data: studentRows }] = await Promise.all([
      supabase.from('halqat').select('*').order('created_at', { ascending: true }),
      supabase
        .from('profiles')
        .select('id, full_name, role, halqa_id')
        .eq('role', 'student')
        .order('full_name', { ascending: true })
    ]);

    if (halqaRows) setHalqat(halqaRows);
    if (studentRows) {
      setStudents(studentRows);
      if (!activeStudentId && studentRows.length > 0) {
        setActiveStudentId(studentRows[0].id);
      }
    }
  }

  useEffect(() => {
    loadHalqatAndStudents();
  }, []);

  // تصفية طلاب الفوج المحدد
  const filteredStudents = useMemo(() => {
    if (selectedHalqaId === 'all') return students;
    return students.filter((s) => s.halqa_id === selectedHalqaId);
  }, [students, selectedHalqaId]);

  useEffect(() => {
    if (filteredStudents.length === 0) {
      setActiveStudentId('');
      return;
    }
    const stillVisible = filteredStudents.some((s) => s.id === activeStudentId);
    if (!stillVisible) {
      setActiveStudentId(filteredStudents[0].id);
    }
  }, [filteredStudents, activeStudentId]);

  const activeTags = useMemo(
    () => getTagsForLesson(lessonTagFilter),
    [getTagsForLesson, lessonTagFilter]
  );

  const visibleCorrections = useMemo(() => {
    if (correctionFilter === 'active') return corrections.filter((c) => !c.is_resolved);
    if (correctionFilter === 'resolved') return corrections.filter((c) => c.is_resolved);
    return corrections;
  }, [corrections, correctionFilter]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeStudentId) || null,
    [students, activeStudentId]
  );

  // جلب تصحيحات الطالب النشط
  async function loadStudentCorrections(studentId) {
    if (!supabase || !studentId) {
      setCorrections([]);
      return;
    }

    const { data, error } = await supabase
      .from('student_corrections')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setCorrections(data);
    }
  }

  useEffect(() => {
    loadStudentCorrections(activeStudentId);
    setSelectedAyah(null);
    setSelectedWordIndices([]);
  }, [activeStudentId]);

  // إنشاء فوج جديد
  async function handleCreateHalqa(e) {
    e.preventDefault();
    if (!supabase || !newHalqaName.trim() || !user) return;

    const { data, error } = await supabase
      .from('halqat')
      .insert({ name: newHalqaName.trim(), teacher_id: user.id })
      .select()
      .single();

    if (!error && data) {
      setHalqat((prev) => [...prev, data]);
      setSelectedHalqaId(data.id);
      setNewHalqaName('');
      setShowNewHalqa(false);
    }
  }

  // إلحاق طالب بالفوج المختار
  async function handleAssignStudentToHalqa() {
    if (!supabase || !assignStudentId || selectedHalqaId === 'all') return;

    const { error } = await supabase
      .from('profiles')
      .update({ halqa_id: selectedHalqaId })
      .eq('id', assignStudentId);

    if (!error) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === assignStudentId ? { ...s, halqa_id: selectedHalqaId } : s
        )
      );
      setAssignStudentId('');
    }
  }

  // تحديد / إلغاء تحديد كلمة في المصحف
  function handleToggleWord(ayahNum, wordIdx) {
    if (selectedAyah !== ayahNum) {
      setSelectedAyah(ayahNum);
      setSelectedWordIndices([wordIdx]);
      return;
    }

    setSelectedWordIndices((prev) => {
      if (prev.includes(wordIdx)) {
        const next = prev.filter((i) => i !== wordIdx);
        if (next.length === 0) setSelectedAyah(null);
        return next;
      }
      return [...prev, wordIdx].sort((a, b) => a - b);
    });
  }

  // حفظ التصحيح في Supabase
  async function handleSaveCorrection() {
    if (!supabase || !user || !activeStudentId || !selectedAyah || selectedWordIndices.length === 0) {
      return;
    }

    setSaving(true);
    setStatusMsg('');
    const rule = getRuleByCategory(selectedRuleId, customTags);

    const { data, error } = await supabase
      .from('student_corrections')
      .insert({
        student_id: activeStudentId,
        teacher_id: user.id,
        surah_number: surahNumber,
        ayah_number: selectedAyah,
        word_indices: selectedWordIndices,
        rule_category: rule.label,
        highlight_color: rule.color,
        teacher_note: teacherNote.trim()
      })
      .select()
      .single();

    setSaving(false);

    if (error) {
      setStatusMsg(`تعذر الحفظ: ${error.message}`);
      return;
    }

    if (data) {
      setCorrections((prev) => [data, ...prev]);
      setSelectedAyah(null);
      setSelectedWordIndices([]);
      setTeacherNote('');
      setStatusMsg('تم حفظ الملاحظة وتلوينها في سجل الطالب بنجاح');
    }
  }

  // تأكيد إتقان الموضع أو إعادته للمراجعة
  async function handleToggleResolved(correction) {
    if (!supabase) return;
    const nextResolved = !correction.is_resolved;

    const { data, error } = await supabase
      .from('student_corrections')
      .update({
        is_resolved: nextResolved,
        resolved_at: nextResolved ? new Date().toISOString() : null
      })
      .eq('id', correction.id)
      .select()
      .single();

    if (!error && data) {
      setCorrections((prev) => prev.map((c) => (c.id === data.id ? data : c)));
    }
  }

  async function handleDeleteCorrection(correctionId) {
    if (!supabase) return;
    const { error } = await supabase
      .from('student_corrections')
      .delete()
      .eq('id', correctionId);

    if (!error) {
      setCorrections((prev) => prev.filter((c) => c.id !== correctionId));
    }
  }

  return (
    <div className="space-y-5">
      {/* الشريط العلوي للأستاذ: إدارة الأفواج + التلاوة + المصحف PDF الاختياري */}
      {!isScreenShareMode && (
        <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-emerald-950 font-bold text-sm">
            <Users className="w-4 h-4 text-emerald-800" />
            <span>الفوج / الحلقة:</span>
          </div>

          <select
            value={selectedHalqaId}
            onChange={(e) => setSelectedHalqaId(e.target.value)}
            className="bg-cream-50 border border-cream-300 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
          >
            <option value="all">جميع الطلاب ({students.length})</option>
            {halqat.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowNewHalqa((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold transition"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>فوج جديد</span>
          </button>

          {showNewHalqa && (
            <form onSubmit={handleCreateHalqa} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newHalqaName}
                onChange={(e) => setNewHalqaName(e.target.value)}
                placeholder="اسم الفوج (مثلاً: الفوج أ)"
                className="px-2.5 py-1 rounded-lg border border-cream-300 text-xs focus:outline-none focus:border-emerald-800"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-emerald-800 text-white text-xs font-bold"
              >
                حفظ
              </button>
            </form>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsPdfOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 border border-gold-400/50 text-emerald-950 text-xs font-bold transition"
        >
          <FileText className="w-4 h-4 text-gold-600" />
          <span>مصحف المدينة (PDF المرجعي)</span>
        </button>
      </div>
      )}

      {/* مشغل التلاوة الصوتية للسورة الحالية */}
      <SurahAudioPlayer
        surahNumber={surahNumber}
        surahName={currentSurah.name}
        activeAyah={playingAyah}
        onClearActiveAyah={() => setPlayingAyah(null)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* القائمة الجانبية: اختيار الطالب القارئ + سجل ملاحظات الطالب */}
        {!isScreenShareMode && (
          <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-800" />
                <span>الطالب القارئ حالياً</span>
              </h3>
              <span className="text-[11px] text-gray-500">
                {filteredStudents.length} طالب
              </span>
            </div>

            {filteredStudents.length === 0 ? (
              <p className="text-xs text-gray-500 bg-cream-50 p-3 rounded-xl">
                لا يوجد طلاب في هذا الفوج بعد.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-1.5">
                {filteredStudents.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveStudentId(st.id)}
                    className={`w-full text-right px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-between ${
                      activeStudentId === st.id
                        ? 'bg-emerald-800 text-white shadow-sm'
                        : 'bg-cream-50 text-emerald-950 hover:bg-cream-100 border border-cream-200'
                    }`}
                  >
                    <span>{st.full_name || 'طالب بدون اسم'}</span>
                    {activeStudentId === st.id && (
                      <span className="text-[10px] bg-gold-400 text-emerald-950 px-2 py-0.5 rounded-full">
                        يقرأ الآن
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {selectedHalqaId !== 'all' && students.length > 0 && (
              <div className="pt-2 border-t border-cream-200 flex items-center gap-1.5">
                <select
                  value={assignStudentId}
                  onChange={(e) => setAssignStudentId(e.target.value)}
                  className="flex-1 bg-cream-50 border border-cream-300 rounded-lg px-2 py-1 text-xs"
                >
                  <option value="">إلحاق طالب بهذا الفوج...</option>
                  {students
                    .filter((s) => s.halqa_id !== selectedHalqaId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={handleAssignStudentToHalqa}
                  disabled={!assignStudentId}
                  className="px-2.5 py-1 rounded-lg bg-emerald-800 text-white text-xs font-bold disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* سجل تصحيحات الطالب النشط */}
          <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-emerald-950">
                سجل تنبيهات: {activeStudent?.full_name || '—'}
              </h3>
              <div className="flex items-center gap-1.5">
                {activeStudent && (
                  <button
                    type="button"
                    onClick={() => setIsMsgPopoverOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px] font-bold transition"
                    title="إرسال رسالة / تنبيه للطالب"
                  >
                    <MessageSquarePlus className="w-3 h-3" />
                    <span>رسالة</span>
                  </button>
                )}
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-cream-100 text-emerald-900">
                  {visibleCorrections.length}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 bg-cream-100 p-1 rounded-xl text-[11px] font-bold">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'active', label: 'تحتاج مراجعة' },
                { id: 'resolved', label: 'تم إتقانها ✓' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCorrectionFilter(t.id)}
                  className={`flex-1 py-1 rounded-lg transition ${
                    correctionFilter === t.id
                      ? 'bg-emerald-800 text-white'
                      : 'text-gray-600 hover:text-emerald-950'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {visibleCorrections.length === 0 ? (
              <p className="text-xs text-gray-500 bg-cream-50 p-3 rounded-xl">
                لا توجد تنبيهات في هذا القسم حالياً.
              </p>
            ) : (
              <div className="max-h-80 overflow-y-auto space-y-2">
                {visibleCorrections.map((c) => {
                  const rule = getRuleByCategory(c.rule_category, customTags);
                  const surahObj = warshQuran.surahs.find(
                    (s) => s.number === Number(c.surah_number)
                  );
                  return (
                    <div
                      key={c.id}
                      className={`p-3 rounded-xl border text-xs space-y-1.5 transition ${
                        c.is_resolved
                          ? 'bg-emerald-50/50 border-emerald-200 opacity-80'
                          : 'bg-cream-50/60 border-cream-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSurahNumber(Number(c.surah_number));
                            setFocusedAyah(Number(c.ayah_number));
                          }}
                          className="font-bold text-emerald-950 hover:text-emerald-700 text-right"
                        >
                          {surahObj?.name || `سورة ${c.surah_number}`} — آية {c.ayah_number}
                        </button>
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                          style={{ backgroundColor: c.highlight_color || rule.color }}
                        >
                          {rule.shortLabel}
                        </span>
                      </div>

                      {c.teacher_note && (
                        <p className="text-[11px] text-gray-700">{c.teacher_note}</p>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => handleToggleResolved(c)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold transition ${
                            c.is_resolved
                              ? 'bg-emerald-700 text-white'
                              : 'bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{c.is_resolved ? 'تم الإتقان ✓' : 'تأكيد الإتقان'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteCorrection(c.id)}
                          className="text-rose-500 hover:text-rose-700 p-1"
                          title="حذف التنبيه"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
        )}

        {/* المساحة الرئيسية: شريط التلوين السريع + المصحف النصي لورش */}
        <div className={`${isScreenShareMode ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-4`}>
          {!isScreenShareMode && (
            <div className="bg-white rounded-2xl border-2 border-gold-400/50 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-950">
                <Highlighter className="w-4 h-4 text-gold-600" />
                <span>
                  {selectedAyah
                    ? `تم تحديد ${selectedWordIndices.length} كلمة في الآية ${selectedAyah}`
                    : 'انقر على الكلمة في المصحف أدناه لتلوين موضع الخطأ'}
                </span>
              </div>

              {statusMsg && (
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg">
                  {statusMsg}
                </span>
              )}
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

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={teacherNote}
                onChange={(e) => setTeacherNote(e.target.value)}
                placeholder="ملاحظة قصيرة للطالب (اختياري)..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50 text-xs focus:outline-none focus:border-emerald-800"
              />
              <button
                type="button"
                disabled={
                  saving ||
                  !activeStudentId ||
                  !selectedAyah ||
                  selectedWordIndices.length === 0
                }
                onClick={handleSaveCorrection}
                className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white text-xs font-bold shadow transition"
              >
                {saving ? 'جارٍ الحفظ...' : 'حفظ التنبيه للطالب'}
              </button>
            </div>
          </div>
          )}

          <WarshMushafViewer
            surahNumber={surahNumber}
            onSelectSurah={(num) => {
              setSurahNumber(num);
              setFocusedAyah(null);
              setSelectedAyah(null);
              setSelectedWordIndices([]);
            }}
            corrections={isScreenShareMode ? [] : corrections}
            showHighlights={!isScreenShareMode}
            interactiveMode={isScreenShareMode ? 'view' : 'teacher'}
            selectedAyah={selectedAyah}
            selectedWordIndices={selectedWordIndices}
            onToggleWord={handleToggleWord}
            focusedAyah={focusedAyah}
            playingAyah={playingAyah}
            customTags={customTags}
            onPlayAyah={(sNum, aNum) =>
              setPlayingAyah({ surahNumber: sNum, ayahNumber: aNum, triggerId: Date.now() })
            }
          />
        </div>
      </div>

      <MushafPdfModal isOpen={isPdfOpen} onClose={() => setIsPdfOpen(false)} />
      <SendMessagePopover
        student={activeStudent}
        isOpen={isMsgPopoverOpen}
        onClose={() => setIsMsgPopoverOpen(false)}
      />
    </div>
  );
}
