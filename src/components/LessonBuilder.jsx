import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Presentation,
  Save,
  Sparkles,
  Trash2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTajweedTags } from '../hooks/useTajweedTags';
import { supabase } from '../lib/supabase';
import { buildStarterLessons } from '../data/starterLessons';
import WarshAyahPicker from './WarshAyahPicker';
import LessonBlockRenderer from './blocks/LessonBlockRenderer';
import LessonPresenterModal from './LessonPresenterModal';
import TagManagerBar from './TagManagerBar';
import { wordKey } from '../utils/warshHelper';
import {
  cleanIncompleteBlockTexts,
  countIncompleteBlockTexts,
  isIncompleteLessonText
} from '../utils/lessonTextGuard';

const BLOCK_TYPES = [
  { type: 'dual_definition', label: 'التعريف المزدوج والقاعدة' },
  { type: 'examples_table', label: 'جدول الأمثلة المقارن' },
  { type: 'poetry_witness', label: 'شواهد المتون الشعرية' },
  { type: 'exception_and_alert', label: 'التعليل والاستثناءات والتنبيهات' },
  { type: 'theory_explanation', label: 'القاعدة والشرح المنظم' },
  { type: 'video_lesson', label: 'فيديو تعليمي (YouTube)' },
  { type: 'reveal_cards', label: 'بطاقات كشف المفاهيم' },
  { type: 'annotated_verses', label: 'تشريح الآيات (نقاط مضيئة)' },
  { type: 'stopping_simulator', label: 'محاكي الوصل والوقف' },
  { type: 'surah_discovery_lab', label: 'مختبر اكتشاف الحكم' },
  { type: 'multi_rule_board', label: 'لوحة التلوين المتعدد' },
  { type: 'interactive_quiz', label: 'تمرين تفاعلي (اختيار / استخراج)' }
];

function createEmptyBlock(type) {
  const id = `blk_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  switch (type) {
    case 'theory_explanation':
      return {
        id,
        type,
        title: 'القاعدة والشرح المنظم',
        golden_rule: '',
        explanation: '',
        key_points: []
      };
    case 'video_lesson':
      return {
        id,
        type,
        title: 'فيديو تعليمي توضيحي',
        youtube_url: '',
        start_seconds: '',
        end_seconds: '',
        caption: ''
      };
    case 'reveal_cards':
      return {
        id,
        type,
        title: 'مفاهيم أساسية',
        cards: [{ front: '', back: '' }]
      };
    case 'annotated_verses':
      return {
        id,
        type,
        title: 'تشريح الآيات ونقاط الضبط',
        surah_number: 87,
        from_ayah: 1,
        to_ayah: 5,
        target_words: []
      };
    case 'stopping_simulator':
      return {
        id,
        type,
        title: 'محاكي الوصل والوقف',
        surah_number: 101,
        from_ayah: 1,
        to_ayah: 3,
        target_words: []
      };
    case 'surah_discovery_lab':
      return {
        id,
        type,
        title: 'مختبر اكتشاف الحكم في السورة',
        surah_number: 114,
        from_ayah: 1,
        to_ayah: 6,
        instruction: '',
        target_words: []
      };
    case 'multi_rule_board':
      return {
        id,
        type,
        title: 'لوحة التلوين المتعدد للأحكام',
        surah_number: 112,
        from_ayah: 1,
        to_ayah: 4,
        target_words: []
      };
    case 'interactive_quiz':
      return {
        id,
        type,
        quiz_type: 'mcq',
        title: 'تمرين تفاعلي',
        question: '',
        options: ['', '', ''],
        correct_index: 0,
        surah_number: 112,
        from_ayah: 1,
        to_ayah: 4,
        target_words: []
      };
    case 'dual_definition':
      return {
        id,
        type,
        title: '',
        term_subtitle: '',
        linguistic_def: '',
        technical_def: '',
        conditions_title: 'الحروف / الشروط',
        mnemonic_phrase: '',
        letters_or_badges: []
      };
    case 'examples_table':
      return {
        id,
        type,
        title: 'جدول الأمثلة التجويدية المقارن',
        subtitle: '',
        columns: ['الحرف', 'مثال من كلمة', 'مثال من كلمتين', 'مثال مع التنوين'],
        mushaf_columns: [1, 2, 3],
        pronunciation_col_index: -1,
        rows: [{ cells: ['', '', '', ''] }]
      };
    case 'poetry_witness':
      return {
        id,
        type,
        title: 'شواهد من المتون التجويدية',
        poet_and_poem: '',
        verses: [{ sadr: '', ajuz: '' }],
        explanation: ''
      };
    case 'exception_and_alert':
      return {
        id,
        type,
        variant: 'warsh_exception',
        title: '',
        mushaf_example: '',
        general_rule: '',
        exception_rule: '',
        correct_pronunciation: '',
        wrong_pronunciation: '',
        alert_note: ''
      };
    default:
      return { id, type };
  }
}

export default function LessonBuilder({
  isMushafOpen = false,
  onOpenMushaf,
  activeStudentId = '',
  onSelectActiveStudent
}) {
  const { user } = useAuth();
  const { allTags, customTags, addCustomTag, deleteCustomTag, reloadTags } =
    useTajweedTags();

  const [lessons, setLessons] = useState([]);
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [presentingLesson, setPresentingLesson] = useState(null);

  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [message, setMessage] = useState('');

  // إعدادات مؤقتة عند النقر على كلمات في محررات القوالب القرآنية
  const [activeRuleId, setActiveRuleId] = useState('ghunnah');

  async function loadLessons() {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .order('order_index', { ascending: true });

    if (!error && data) {
      setLessons(data);
      if (data.length > 0 && !selectedLessonId) {
        setSelectedLessonId(data[0].id);
        setDraft(structuredClone(data[0]));
      }
    }
  }

  useEffect(() => {
    loadLessons();
  }, []);

  function selectLesson(lesson) {
    setSelectedLessonId(lesson.id);
    setDraft(structuredClone(lesson));
    setPreviewMode(false);
    setMessage('');
  }

  async function handleSeedStarterLessons() {
    if (!supabase || !user) return;
    setSeeding(true);
    setMessage('');

    const starter = buildStarterLessons();
    const existingTitles = new Set(lessons.map((l) => l.title));
    const toInsert = starter
      .filter((s) => !existingTitles.has(s.title))
      .map((s) => ({ ...s, created_by: user.id }));

    if (toInsert.length === 0) {
      setSeeding(false);
      setMessage(`الدروس التمهيدية (${starter.length} دروس) موجودة بالفعل في قاعدة البيانات.`);
      return;
    }

    const { data, error } = await supabase
      .from('lessons')
      .insert(toInsert)
      .select();

    setSeeding(false);
    if (error) {
      setMessage(`تعذر تهيئة الدروس: ${error.message}`);
      return;
    }

    if (data) {
      await loadLessons();
      await reloadTags();
      setMessage(`تمت تهيئة ${data.length} دروس تمهيدية برواية ورش بنجاح!`);
    }
  }

  async function handleCreateNewLesson() {
    if (!supabase || !user) return;
    const nextOrder = lessons.length + 1;
    const { data, error } = await supabase
      .from('lessons')
      .insert({
        title: `درس جديد ${nextOrder}`,
        description: '',
        order_index: nextOrder,
        blocks: [createEmptyBlock('reveal_cards')],
        is_published: false,
        created_by: user.id
      })
      .select()
      .single();

    if (!error && data) {
      setLessons((prev) => [...prev, data]);
      selectLesson(data);
    }
  }

  async function handleSaveDraft() {
    if (!supabase || !draft) return;
    setSaving(true);
    setMessage('');

    const { data, error } = await supabase
      .from('lessons')
      .update({
        title: draft.title,
        description: draft.description,
        order_index: Number(draft.order_index) || 1,
        blocks: draft.blocks || [],
        is_published: Boolean(draft.is_published),
        updated_at: new Date().toISOString()
      })
      .eq('id', draft.id)
      .select()
      .single();

    setSaving(false);
    if (error) {
      setMessage(`خطأ أثناء الحفظ: ${error.message}`);
      return;
    }

    if (data) {
      setLessons((prev) =>
        prev
          .map((l) => (l.id === data.id ? data : l))
          .sort((a, b) => a.order_index - b.order_index)
      );
      setDraft(structuredClone(data));
      setMessage('تم حفظ الدرس وتحديثه بنجاح');
    }
  }

  async function handleDeleteLesson(id) {
    if (!supabase) return;
    const { error } = await supabase.from('lessons').delete().eq('id', id);
    if (!error) {
      const remaining = lessons.filter((l) => l.id !== id);
      setLessons(remaining);
      if (remaining.length > 0) selectLesson(remaining[0]);
      else {
        setSelectedLessonId(null);
        setDraft(null);
      }
    }
  }

  function updateBlock(idx, updatedBlock) {
    setDraft((prev) => {
      const nextBlocks = [...(prev.blocks || [])];
      nextBlocks[idx] = updatedBlock;
      return { ...prev, blocks: nextBlocks };
    });
  }

  function removeBlock(idx) {
    setDraft((prev) => ({
      ...prev,
      blocks: (prev.blocks || []).filter((_, i) => i !== idx)
    }));
  }

  function moveBlock(idx, dir) {
    setDraft((prev) => {
      const list = [...(prev.blocks || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, blocks: list };
    });
  }

  return (
    <div className="space-y-5">
      {/* شريط أدوات الاستوديو العلوي */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-emerald-800" />
          <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
            استوديو بناء الدروس بالقوالب التفاعلية
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSeedStarterLessons}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 text-xs font-extrabold shadow-sm transition disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {seeding
                ? 'جارٍ التهيئة...'
                : 'تهيئة الدروس التمهيدية الجاهزة (9 دروس)'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCreateNewLesson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>درس جديد</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 px-4 py-2.5 rounded-xl text-xs font-bold">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* قائمة الدروس */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-2.5">
          <div className="text-xs font-extrabold text-gray-500 pb-1 border-b border-cream-200">
            قائمة الدروس ({lessons.length})
          </div>

          {lessons.length === 0 ? (
            <p className="text-xs text-gray-500 bg-cream-50 p-3 rounded-xl">
              لا توجد دروس بعد. اضغط على «تهيئة الدروس التمهيدية الجاهزة» للبدء فوراً.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-[65vh] overflow-y-auto">
              {lessons.map((lesson) => (
                <div
                  key={lesson.id}
                  onClick={() => selectLesson(lesson)}
                  className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-2 ${
                    selectedLessonId === lesson.id
                      ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                      : 'bg-cream-50/70 border-cream-300 hover:bg-cream-100 text-emerald-950'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {lesson.order_index}. {lesson.title}
              </div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        selectedLessonId === lesson.id
                          ? 'text-emerald-100'
                          : 'text-gray-500'
                      }`}
                    >
                      {(lesson.blocks || []).length} قوالب •{' '}
                      {lesson.is_published ? 'منشور للطلاب' : 'مسودة'}
              </div>
              </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPresentingLesson(lesson);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold transition ${
                        selectedLessonId === lesson.id
                          ? 'bg-gold-400 text-emerald-950 hover:bg-gold-500'
                          : 'bg-emerald-800 text-white hover:bg-emerald-900'
                      }`}
                      title="ابدأ شرح الدرس (وضع العرض)"
                    >
                      <Presentation className="w-3 h-3" />
                      <span>شرح</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteLesson(lesson.id);
                      }}
                      className={`p-1 rounded-lg ${
                        selectedLessonId === lesson.id
                          ? 'text-rose-200 hover:text-white'
                          : 'text-rose-500 hover:text-rose-700'
                      }`}
                      title="حذف الدرس"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
              </div>
              </div>
              ))}
            </div>
          )}
        </aside>

        {/* محرر الدرس */}
        <div className="lg:col-span-8 space-y-4">
          {!draft ? (
            <div className="bg-white rounded-2xl border border-cream-300 p-8 text-center text-xs text-gray-500">
              اختر درساً من القائمة أو أنشئ درساً جديداً للبدء في التحرير.
            </div>
          ) : (
            <>
              <div className="bg-white rounded-2xl border-2 border-emerald-800/30 p-4 sm:p-5 shadow-sm space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <div className="sm:col-span-7">
                    <label className="block font-bold text-gray-700 mb-1">
                      عنوان الدرس
                    </label>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) =>
                        setDraft({ ...draft, title: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50 font-bold text-emerald-950 focus:outline-none focus:border-emerald-800"
                    />
              </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-gray-700 mb-1">
                      الترتيب
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={draft.order_index}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          order_index: Number(e.target.value)
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50 font-bold text-emerald-950"
                    />
              </div>
                  <div className="sm:col-span-3 flex items-end">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, is_published: !draft.is_published })
                      }
                      className={`w-full py-2 px-3 rounded-xl font-bold border flex items-center justify-center gap-1.5 transition ${
                        draft.is_published
                          ? 'bg-emerald-100 border-emerald-400 text-emerald-950'
                          : 'bg-amber-50 border-amber-300 text-amber-900'
                      }`}
                    >
                      {draft.is_published ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>منشور</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>مسودة</span>
                        </>
                      )}
                    </button>
              </div>
              </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-cream-200">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPresentingLesson(draft)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 text-xs font-extrabold shadow-sm transition"
                    >
                      <Presentation className="w-4 h-4" />
                      <span>ابدأ شرح الدرس (وضع العرض)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode((v) => !v)}
                      className="px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 text-xs font-bold border border-cream-300"
                    >
                      {previewMode ? 'العودة للتحرير' : 'معاينة كطالب 👁️'}
                    </button>
              </div>

                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow transition disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}</span>
                  </button>
              </div>
                <div className="pt-3 border-t border-cream-200 space-y-2">
                  <div className="text-xs font-extrabold text-emerald-950">
                    وسوم قواعد هذا الدرس (تظهر كأزرار سريعة في الحصة الحية):
                  </div>
                  <TagManagerBar
                    tags={customTags.filter((t) => t.lessonId === draft.id)}
                    fixedLessonId={draft.id}
                    onAddTag={addCustomTag}
                    onDeleteTag={deleteCustomTag}
                  />
                </div>
              </div>

              {countIncompleteBlockTexts(draft.blocks) > 0 && (
                <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2 text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold">
                        تنبيه: توجد نصوص تجريبية أو غير مكتملة (
                        {countIncompleteBlockTexts(draft.blocks)}) في هذا الدرس
                      </p>
                      <p className="text-amber-800 mt-0.5">
                        يُنصح باستبدال أي نص تجريبي بشرح علمي واضح قبل النشر؛ أو نظّف الحقول تلقائياً واكتب الشرح الصحيح.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({
                        ...prev,
                        blocks: cleanIncompleteBlockTexts(prev.blocks || [])
                      }));
                      setMessage(
                        'تم تنظيف النصوص التجريبية غير المكتملة؛ راجع الحقول ثم اضغط «حفظ التغييرات».'
                      );
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-sm transition shrink-0"
                  >
                    تنظيف النصوص التجريبية
                  </button>
                </div>
              )}

              {previewMode ? (
                <div className="space-y-4">
                  {(draft.blocks || []).map((blk) => (
                    <LessonBlockRenderer key={blk.id} block={blk} />
                  ))}
              </div>
              ) : (
                <div className="space-y-4">
                  {(draft.blocks || []).map((blk, idx) => (
                    <BlockEditorCard
                      key={blk.id || idx}
                      block={blk}
                      index={idx}
                      total={(draft.blocks || []).length}
                      allTags={allTags}
                      activeRuleId={activeRuleId}
                      onSelectRuleId={setActiveRuleId}
                      onChange={(updated) => updateBlock(idx, updated)}
                      onRemove={() => removeBlock(idx)}
                      onMove={(dir) => moveBlock(idx, dir)}
                    />
                  ))}

                  {/* إضافة قالب جديد للدرس */}
                  <div className="bg-cream-100 border-2 border-dashed border-gold-400/70 rounded-2xl p-4 space-y-2.5">
                    <div className="text-xs font-extrabold text-emerald-950">
                      + إضافة قالب تفاعلي جديد للدرس:
              </div>
                    <div className="flex flex-wrap gap-2">
                      {BLOCK_TYPES.map((bt) => (
                        <button
                          key={bt.type}
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              blocks: [
                                ...(draft.blocks || []),
                                createEmptyBlock(bt.type)
                              ]
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-800 hover:text-white border border-cream-300 text-xs font-bold text-emerald-950 transition shadow-sm"
                        >
                          + {bt.label}
                        </button>
                      ))}
              </div>
              </div>
              </div>
              )}
            </>
          )}
        </div>
      </div>

      <LessonPresenterModal
        isOpen={Boolean(presentingLesson)}
        onClose={() => setPresentingLesson(null)}
        lesson={presentingLesson}
        isMushafOpen={isMushafOpen}
        onOpenMushaf={onOpenMushaf}
        activeStudentId={activeStudentId}
        onSelectActiveStudent={onSelectActiveStudent}
      />
    </div>
  );
}

function BlockEditorCard({
  block,
  index,
  total,
  allTags = [],
  activeRuleId,
  onSelectRuleId,
  onChange,
  onRemove,
  onMove
}) {
  const typeLabel =
    BLOCK_TYPES.find((t) => t.type === block.type)?.label || block.type;

  const targetWords = block.target_words || [];

  function handleRangeChange({ surahNumber, fromAyah, toAyah }) {
    onChange({
      ...block,
      surah_number: surahNumber,
      from_ayah: fromAyah,
      to_ayah: toAyah,
      target_words: []
    });
  }

  function handleToggleSimpleWord(ayah, wordIndex) {
    const exists = targetWords.some(
      (w) => w.ayah === ayah && w.word_index === wordIndex
    );
    const next = exists
      ? targetWords.filter(
          (w) => !(w.ayah === ayah && w.word_index === wordIndex)
        )
      : [...targetWords, { ayah, word_index: wordIndex }];
    onChange({ ...block, target_words: next });
  }

  function handleToggleRuleWord(ayah, wordIndex) {
    const exists = targetWords.some(
      (w) => w.ayah === ayah && w.word_index === wordIndex
    );
    const next = exists
      ? targetWords.filter(
          (w) => !(w.ayah === ayah && w.word_index === wordIndex)
        )
      : [...targetWords, { ayah, word_index: wordIndex, rule_id: activeRuleId }];
    onChange({ ...block, target_words: next });
  }

  function handleToggleAnnotatedWord(ayah, wordIndex, wordText) {
    const exists = targetWords.some(
      (w) => w.ayah === ayah && w.word_index === wordIndex
    );
    const next = exists
      ? targetWords.filter(
          (w) => !(w.ayah === ayah && w.word_index === wordIndex)
        )
      : [
          ...targetWords,
          {
            ayah,
            word_index: wordIndex,
            badge: 'ضبط ورش',
            color: '#065F46',
            title: wordText,
            explanation: ''
          }
        ];
    onChange({ ...block, target_words: next });
  }

  function handleToggleStoppingWord(ayah, wordIndex, wordText) {
    const exists = targetWords.some(
      (w) => w.ayah === ayah && w.word_index === wordIndex
    );
    const next = exists
      ? targetWords.filter(
          (w) => !(w.ayah === ayah && w.word_index === wordIndex)
        )
      : [
          ...targetWords,
          {
            ayah,
            word_index: wordIndex,
            wasl_form: wordText,
            waqf_form: wordText,
            rule_label: '',
            explanation: ''
          }
        ];
    onChange({ ...block, target_words: next });
  }

  return (
    <div className="bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-2.5">
        <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-950 text-xs font-extrabold">
          قالب {index + 1}: {typeLabel}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            className="p-1.5 rounded-lg bg-cream-100 hover:bg-cream-200 disabled:opacity-30"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
            className="p-1.5 rounded-lg bg-cream-100 hover:bg-cream-200 disabled:opacity-30"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <input
        type="text"
        value={block.title || ''}
        onChange={(e) => onChange({ ...block, title: e.target.value })}
        placeholder="عنوان القالب..."
        className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs font-bold text-emerald-950"
      />

      {block.type === 'reveal_cards' && (
        <div className="space-y-2.5">
          {(block.cards || []).map((card, cIdx) => (
            <div
              key={cIdx}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-cream-50 p-3 rounded-xl border border-cream-200"
            >
              <input
                type="text"
                value={card.front}
                onChange={(e) => {
                  const cards = [...(block.cards || [])];
                  cards[cIdx] = { ...cards[cIdx], front: e.target.value };
                  onChange({ ...block, cards });
                }}
                placeholder="وجه البطاقة (العنوان)"
                className="px-2.5 py-1.5 rounded-lg border border-cream-300 text-xs font-bold"
              />
              <input
                type="text"
                value={card.back}
                onChange={(e) => {
                  const cards = [...(block.cards || [])];
                  cards[cIdx] = { ...cards[cIdx], back: e.target.value };
                  onChange({ ...block, cards });
                }}
                placeholder="محتوى البطاقة عند الكشف"
                className="px-2.5 py-1.5 rounded-lg border border-cream-300 text-xs"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...block,
                cards: [...(block.cards || []), { front: '', back: '' }]
              })
            }
            className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-900 text-xs font-bold border border-emerald-200"
          >
            + إضافة بطاقة
          </button>
        </div>
      )}

      {block.type === 'surah_discovery_lab' && (
        <div className="space-y-3">
          <input
            type="text"
            value={block.instruction || ''}
            onChange={(e) => onChange({ ...block, instruction: e.target.value })}
            placeholder="تعليمة للطالب (مثال: انقر على مواضع الغنة)"
            className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs"
          />
          <WarshAyahPicker
            surahNumber={block.surah_number}
            fromAyah={block.from_ayah}
            toAyah={block.to_ayah}
            onRangeChange={handleRangeChange}
            onWordClick={handleToggleSimpleWord}
            isWordSelected={(a, w) =>
              targetWords.some((t) => t.ayah === a && t.word_index === w)
            }
            helperText={`الكلمات المحددة كإجابات صحيحة: ${targetWords.length}`}
          />
        </div>
      )}

      {block.type === 'multi_rule_board' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {allTags.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectRuleId(r.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 ${
                  activeRuleId === r.id
                    ? 'ring-2 ring-emerald-900 bg-cream-100 border-emerald-900'
                    : 'bg-white border-cream-300'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: r.color }}
                />
                <span>{r.shortLabel}</span>
              </button>
            ))}
          </div>
          <WarshAyahPicker
            surahNumber={block.surah_number}
            fromAyah={block.from_ayah}
            toAyah={block.to_ayah}
            onRangeChange={handleRangeChange}
            onWordClick={handleToggleRuleWord}
            getWordBadgeColor={(a, w) => {
              const found = targetWords.find(
                (t) => t.ayah === a && t.word_index === w
              );
              if (!found) return null;
              return (
                allTags.find((r) => r.id === found.rule_id)?.color || '#065F46'
              );
            }}
            helperText="اختر الحكم من الأعلى ثم انقر على الكلمات الموافقة له"
          />
        </div>
      )}

      {block.type === 'annotated_verses' && (
        <div className="space-y-3">
          <WarshAyahPicker
            surahNumber={block.surah_number}
            fromAyah={block.from_ayah}
            toAyah={block.to_ayah}
            onRangeChange={handleRangeChange}
            onWordClick={handleToggleAnnotatedWord}
            isWordSelected={(a, w) =>
              targetWords.some((t) => t.ayah === a && t.word_index === w)
            }
            helperText="انقر على كلمة لإضافة بطاقة شرح منبثقة فوقها"
          />
          {targetWords.map((tw, twIdx) => {
            const hasIncomplete = isIncompleteLessonText(tw.explanation);
            return (
              <div
                key={wordKey(tw.ayah, tw.word_index)}
                className={`p-3 rounded-xl border text-xs space-y-2 ${
                  hasIncomplete
                    ? 'bg-amber-50/90 border-amber-400'
                    : 'bg-cream-50 border-cream-200'
                }`}
              >
                {hasIncomplete && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-amber-900">
                    <span className="inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      نص تجريبي غير مكتمل — استبدله بشرح علمي صحيح
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...targetWords];
                        next[twIdx] = { ...next[twIdx], explanation: '' };
                        onChange({ ...block, target_words: next });
                      }}
                      className="px-2 py-0.5 rounded-lg bg-amber-200/80 hover:bg-amber-300 text-amber-950"
                    >
                      مسح النص التجريبي
                    </button>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={tw.title || ''}
                    onChange={(e) => {
                      const next = [...targetWords];
                      next[twIdx] = { ...next[twIdx], title: e.target.value };
                      onChange({ ...block, target_words: next });
                    }}
                    placeholder="الكلمة أو عنوان الشرح"
                    className="px-2 py-1.5 rounded-lg border border-cream-300 font-mushaf text-base"
                  />
                  <input
                    type="text"
                    value={tw.badge || ''}
                    onChange={(e) => {
                      const next = [...targetWords];
                      next[twIdx] = { ...next[twIdx], badge: e.target.value };
                      onChange({ ...block, target_words: next });
                    }}
                    placeholder="الوسم (مثلاً: نقل الحركة)"
                    className="px-2 py-1.5 rounded-lg border border-cream-300"
                  />
                  <input
                    type="text"
                    value={tw.explanation || ''}
                    onChange={(e) => {
                      const next = [...targetWords];
                      next[twIdx] = { ...next[twIdx], explanation: e.target.value };
                      onChange({ ...block, target_words: next });
                    }}
                    placeholder="اكتب شرح علامة الضبط أو الحكم هنا..."
                    className={`px-2 py-1.5 rounded-lg border ${
                      hasIncomplete
                        ? 'border-amber-500 bg-white'
                        : 'border-cream-300'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {block.type === 'stopping_simulator' && (
        <div className="space-y-3">
          <WarshAyahPicker
            surahNumber={block.surah_number}
            fromAyah={block.from_ayah}
            toAyah={block.to_ayah}
            onRangeChange={handleRangeChange}
            onWordClick={handleToggleStoppingWord}
            isWordSelected={(a, w) =>
              targetWords.some((t) => t.ayah === a && t.word_index === w)
            }
            helperText="انقر على كلمات الوقف لتحديد صيغتي الوصل والوقف"
          />
          {targetWords.map((tw, twIdx) => (
            <div
              key={wordKey(tw.ayah, tw.word_index)}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-cream-50 p-3 rounded-xl border border-cream-200 text-xs"
            >
              <input
                type="text"
                value={tw.wasl_form || ''}
                onChange={(e) => {
                  const next = [...targetWords];
                  next[twIdx] = { ...next[twIdx], wasl_form: e.target.value };
                  onChange({ ...block, target_words: next });
                }}
                placeholder="في الوصل"
                className="px-2 py-1.5 rounded-lg border border-cream-300 mushaf-text text-base"
              />
              <input
                type="text"
                value={tw.waqf_form || ''}
                onChange={(e) => {
                  const next = [...targetWords];
                  next[twIdx] = { ...next[twIdx], waqf_form: e.target.value };
                  onChange({ ...block, target_words: next });
                }}
                placeholder="في الوقف"
                className="px-2 py-1.5 rounded-lg border border-cream-300 mushaf-text text-base"
              />
              <input
                type="text"
                value={tw.rule_label || ''}
                onChange={(e) => {
                  const next = [...targetWords];
                  next[twIdx] = { ...next[twIdx], rule_label: e.target.value };
                  onChange({ ...block, target_words: next });
                }}
                placeholder="نوع الوقف"
                className="px-2 py-1.5 rounded-lg border border-cream-300"
              />
            </div>
          ))}
        </div>
      )}

      {block.type === 'interactive_quiz' && (
        <div className="space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...block, quiz_type: 'mcq' })}
              className={`px-3 py-1.5 rounded-lg font-bold border ${
                (block.quiz_type || 'mcq') === 'mcq'
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-cream-50 border-cream-300'
              }`}
            >
              اختيار من متعدد
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...block, quiz_type: 'extraction' })}
              className={`px-3 py-1.5 rounded-lg font-bold border ${
                block.quiz_type === 'extraction'
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-cream-50 border-cream-300'
              }`}
            >
              استخراج عملي من الآية
            </button>
          </div>

          <input
            type="text"
            value={block.question || ''}
            onChange={(e) => onChange({ ...block, question: e.target.value })}
            placeholder="نص السؤال..."
            className="w-full px-3 py-2 rounded-xl border border-cream-300 font-bold"
          />

          {(block.quiz_type || 'mcq') === 'mcq' ? (
            <div className="space-y-2">
              {(block.options || []).map((opt, oIdx) => (
                <div key={oIdx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct_${block.id}`}
                    checked={Number(block.correct_index) === oIdx}
                    onChange={() => onChange({ ...block, correct_index: oIdx })}
                  />
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const opts = [...(block.options || [])];
                      opts[oIdx] = e.target.value;
                      onChange({ ...block, options: opts });
                    }}
                    placeholder={`الخيار ${oIdx + 1}`}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-cream-300"
                  />
              </div>
              ))}
            </div>
          ) : (
            <WarshAyahPicker
              surahNumber={block.surah_number || 2}
              fromAyah={block.from_ayah || 1}
              toAyah={block.to_ayah || 4}
              onRangeChange={handleRangeChange}
              onWordClick={handleToggleSimpleWord}
              isWordSelected={(a, w) =>
                targetWords.some((t) => t.ayah === a && t.word_index === w)
              }
              helperText={`انقر على الكلمات المطلوب من الطالب استخراجها (${targetWords.length} محددة)`}
            />
          )}
        </div>
      )}

      {block.type === 'theory_explanation' && (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              نص القاعدة الذهبية
            </label>
            <input
              type="text"
              value={block.golden_rule || ''}
              onChange={(e) => onChange({ ...block, golden_rule: e.target.value })}
              placeholder="القاعدة المختصرة التي تبرز في الصندوق..."
              className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50 font-bold text-emerald-950"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              الشرح المفصل (كل سطر يظهر كفقرة)
            </label>
            <textarea
              rows={3}
              value={
                Array.isArray(block.paragraphs)
                  ? block.paragraphs.join('\n')
                  : block.explanation || ''
              }
              onChange={(e) =>
                onChange({
                  ...block,
                  explanation: e.target.value,
                  paragraphs: e.target.value.split('\n').filter((p) => p.trim())
                })
              }
              placeholder="اكتب فقرات الشرح هنا..."
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/40"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              النقاط الرئيسية والأمثلة (سطر لكل نقطة)
            </label>
            <textarea
              rows={3}
              value={(block.key_points || []).join('\n')}
              onChange={(e) =>
                onChange({
                  ...block,
                  key_points: e.target.value.split('\n').filter((p) => p.trim())
                })
              }
              placeholder="أضف الأمثلة والتنبيهات التطبيقية..."
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/40"
            />
          </div>
        </div>
      )}

      {block.type === 'video_lesson' && (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              رابط الفيديو على YouTube
            </label>
            <input
              type="url"
              dir="ltr"
              value={block.youtube_url || ''}
              onChange={(e) => onChange({ ...block, youtube_url: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50 text-left"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-bold text-gray-700 mb-1">
                بداية المقطع بالثواني (اختياري)
              </label>
              <input
                type="number"
                min={0}
                value={block.start_seconds || ''}
                onChange={(e) =>
                  onChange({ ...block, start_seconds: e.target.value })
                }
                placeholder="مثال: 45"
                className="w-full px-3 py-2 rounded-xl border border-cream-300"
              />
            </div>
            <div>
              <label className="block font-bold text-gray-700 mb-1">
                نهاية المقطع بالثواني (اختياري)
              </label>
              <input
                type="number"
                min={0}
                value={block.end_seconds || ''}
                onChange={(e) =>
                  onChange({ ...block, end_seconds: e.target.value })
                }
                placeholder="مثال: 180"
                className="w-full px-3 py-2 rounded-xl border border-cream-300"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              تعليق توضيحي أسفل الفيديو
            </label>
            <input
              type="text"
              value={block.caption || ''}
              onChange={(e) => onChange({ ...block, caption: e.target.value })}
              placeholder="ملاحظة للطالب أثناء مشاهدة المقطع..."
              className="w-full px-3 py-2 rounded-xl border border-cream-300"
            />
          </div>
        </div>
      )}

      {block.type === 'dual_definition' && (
        <div className="space-y-3 text-xs">
          <input
            type="text"
            value={block.term_subtitle || ''}
            onChange={(e) =>
              onChange({ ...block, term_subtitle: e.target.value })
            }
            placeholder="عنوان فرعي مختصر للمصطلح (اختياري)..."
            className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-emerald-900 mb-1">
                التعريف لغةً
              </label>
              <textarea
                rows={3}
                value={block.linguistic_def || ''}
                onChange={(e) =>
                  onChange({ ...block, linguistic_def: e.target.value })
                }
                placeholder="اكتب المعنى اللغوي للمصطلح..."
                className="w-full px-3 py-2 rounded-xl border border-emerald-700/30 bg-emerald-50/30"
              />
            </div>

            <div>
              <label className="block font-bold text-gold-600 mb-1">
                التعريف اصطلاحاً
              </label>
              <textarea
                rows={3}
                value={block.technical_def || ''}
                onChange={(e) =>
                  onChange({ ...block, technical_def: e.target.value })
                }
                placeholder="اكتب التعريف التجويدي الاصطلاحي عند القراء..."
                className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-bold text-gray-700 mb-1">
                عنوان قسم الحروف أو الشروط
              </label>
              <input
                type="text"
                value={block.conditions_title || ''}
                onChange={(e) =>
                  onChange({ ...block, conditions_title: e.target.value })
                }
                placeholder="مثال: الحروف / الشروط"
                className="w-full px-3 py-2 rounded-xl border border-cream-300"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">
                الجملة الجامعة (إن وُجدت)
              </label>
              <input
                type="text"
                value={block.mnemonic_phrase || ''}
                onChange={(e) =>
                  onChange({ ...block, mnemonic_phrase: e.target.value })
                }
                placeholder="مثال: أخي هاك علماً حازه غير خاسر"
                className="w-full px-3 py-2 rounded-xl border border-cream-300"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              شارات الحروف أو الشروط (افصل بينها بفاصلة «،» — أو اتركها فارغة لاستخراج أوائل كلمات الجملة الجامعة تلقائياً)
            </label>
            <input
              type="text"
              value={(block.letters_or_badges || []).join('، ')}
              onChange={(e) =>
                onChange({
                  ...block,
                  letters_or_badges: e.target.value
                    .split(/[،,]/)
                    .map((s) => s.trim())
                    .filter(Boolean)
                })
              }
              placeholder="مثال: ء، هـ، ع، ح، غ، خ"
              className="w-full px-3 py-2 rounded-xl border border-cream-300"
            />
          </div>
        </div>
      )}

      {block.type === 'examples_table' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={block.subtitle || ''}
              onChange={(e) => onChange({ ...block, subtitle: e.target.value })}
              placeholder="وصف مختصر أسفل عنوان الجدول (اختياري)..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-cream-300"
            />

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...block,
                    columns: [
                      'الحرف',
                      'مثال من كلمة',
                      'مثال من كلمتين',
                      'مثال مع التنوين'
                    ],
                    mushaf_columns: [1, 2, 3],
                    pronunciation_col_index: -1,
                    rows: (block.rows || [{ cells: [] }]).map((r) => ({
                      cells: [0, 1, 2, 3].map((i) => r.cells?.[i] || '')
                    }))
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-cream-100 hover:bg-cream-200 font-bold border border-cream-300"
              >
                قالب ٤ أعمدة (حرف/كلمة/كلمتين/تنوين)
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...block,
                    columns: ['الحالة', 'الكلمة رسماً', 'طريقة النطق'],
                    mushaf_columns: [1],
                    pronunciation_col_index: 2,
                    rows: (block.rows || [{ cells: [] }]).map((r) => ({
                      cells: [0, 1, 2].map((i) => r.cells?.[i] || '')
                    }))
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold border border-emerald-200"
              >
                قالب ٣ أعمدة (الحالة/الكلمة/النطق)
              </button>
            </div>
          </div>

          <div className="bg-cream-50 border border-cream-300 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-emerald-950">
                أعمدة الجدول ({(block.columns || []).length})
              </span>
              <button
                type="button"
                onClick={() => {
                  const cols = [
                    ...(block.columns || []),
                    `عمود ${(block.columns || []).length + 1}`
                  ];
                  const nextRows = (block.rows || []).map((r) => ({
                    ...r,
                    cells: [...(r.cells || []), '']
                  }));
                  onChange({ ...block, columns: cols, rows: nextRows });
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-800 text-white font-bold"
              >
                + عمود
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
              {(block.columns || []).map((colName, cIdx) => {
                const isMushaf = (block.mushaf_columns || []).includes(cIdx);
                const isPronCol =
                  Number(block.pronunciation_col_index) === cIdx;
                return (
                  <div
                    key={cIdx}
                    className="bg-white border border-cream-300 rounded-xl p-2 space-y-1.5"
                  >
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={colName}
                        onChange={(e) => {
                          const cols = [...(block.columns || [])];
                          cols[cIdx] = e.target.value;
                          onChange({ ...block, columns: cols });
                        }}
                        placeholder={`عنوان العمود ${cIdx + 1}`}
                        className="w-full px-2 py-1 rounded-lg border border-cream-300 font-bold"
                      />
                      {(block.columns || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const cols = (block.columns || []).filter(
                              (_, i) => i !== cIdx
                            );
                            const nextMushaf = (block.mushaf_columns || [])
                              .filter((i) => i !== cIdx)
                              .map((i) => (i > cIdx ? i - 1 : i));
                            const nextRows = (block.rows || []).map((r) => ({
                              ...r,
                              cells: (r.cells || []).filter((_, i) => i !== cIdx)
                            }));
                            onChange({
                              ...block,
                              columns: cols,
                              mushaf_columns: nextMushaf,
                              pronunciation_col_index: isPronCol
                                ? -1
                                : Number(block.pronunciation_col_index) > cIdx
                                  ? Number(block.pronunciation_col_index) - 1
                                  : block.pronunciation_col_index,
                              rows: nextRows
                            });
                          }}
                          className="p-1 text-rose-500 hover:text-rose-700"
                          title="حذف العمود"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          const cur = new Set(block.mushaf_columns || []);
                          if (cur.has(cIdx)) cur.delete(cIdx);
                          else cur.add(cIdx);
                          onChange({
                            ...block,
                            mushaf_columns: Array.from(cur)
                          });
                        }}
                        className={`px-2 py-0.5 rounded border ${
                          isMushaf
                            ? 'bg-emerald-800 text-white border-emerald-800'
                            : 'bg-cream-50 text-gray-600 border-cream-300'
                        }`}
                      >
                        خط المصحف
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...block,
                            pronunciation_col_index: isPronCol ? -1 : cIdx
                          })
                        }
                        className={`px-2 py-0.5 rounded border ${
                          isPronCol
                            ? 'bg-gold-400 text-emerald-950 border-gold-500'
                            : 'bg-cream-50 text-gray-600 border-cream-300'
                        }`}
                      >
                        عمود اختبار
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-gray-600">
                صفوف الأمثلة ({(block.rows || []).length}) — ضع موضع الحكم بين [أقواس مربعة] لتمييزه باللون الذهبي
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...block,
                    rows: [
                      ...(block.rows || []),
                      {
                        cells: (block.columns || []).map(() => '')
                      }
                    ]
                  })
                }
                className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-900 font-bold border border-emerald-200"
              >
                + إضافة صف
              </button>
            </div>

            {(block.rows || []).map((row, rIdx) => (
              <div
                key={rIdx}
                className="bg-cream-50/70 border border-cream-300 rounded-xl p-2.5 flex items-start gap-2"
              >
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                  {(block.columns || []).map((colName, cIdx) => {
                    const isMushaf = (block.mushaf_columns || []).includes(cIdx);
                    return (
                      <input
                        key={cIdx}
                        type="text"
                        value={row.cells?.[cIdx] || ''}
                        onChange={(e) => {
                          const nextRows = [...(block.rows || [])];
                          const nextCells = (block.columns || []).map(
                            (_, ci) => row.cells?.[ci] || ''
                          );
                          nextCells[cIdx] = e.target.value;
                          nextRows[rIdx] = { ...row, cells: nextCells };
                          onChange({ ...block, rows: nextRows });
                        }}
                        placeholder={colName}
                        className={`px-2.5 py-1.5 rounded-lg border border-cream-300 bg-white ${
                          isMushaf ? 'font-mushaf text-base' : ''
                        }`}
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...block,
                      rows: (block.rows || []).filter((_, i) => i !== rIdx)
                    })
                  }
                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0"
                  title="حذف الصف"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {block.type === 'poetry_witness' && (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              اسم المنظومة والناظم
            </label>
            <input
              type="text"
              value={block.poet_and_poem || ''}
              onChange={(e) =>
                onChange({ ...block, poet_and_poem: e.target.value })
              }
              placeholder="مثال: قال الإمام ابن بري في «الدرر اللوامع» / قال الجمزوري في «تحفة الأطفال»"
              className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50 font-bold text-emerald-950"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-700">
                الأبيات الشعرية (الصدر والعجز)
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...block,
                    verses: [...(block.verses || []), { sadr: '', ajuz: '' }]
                  })
                }
                className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-900 font-bold border border-emerald-200"
              >
                + إضافة بيت شعري
              </button>
            </div>

            {(block.verses || []).map((v, vIdx) => (
              <div
                key={vIdx}
                className="flex flex-col sm:flex-row items-center gap-2 bg-cream-50 border border-gold-400/50 rounded-xl p-2.5"
              >
                <input
                  type="text"
                  value={v.sadr || ''}
                  onChange={(e) => {
                    const next = [...(block.verses || [])];
                    next[vIdx] = { ...next[vIdx], sadr: e.target.value };
                    onChange({ ...block, verses: next });
                  }}
                  placeholder="الشطر الأول (الصدر)"
                  className="flex-1 w-full px-3 py-1.5 rounded-lg border border-cream-300 bg-white font-quran text-base"
                />
                <span className="text-gold-600 font-bold hidden sm:inline">✦</span>
                <input
                  type="text"
                  value={v.ajuz || ''}
                  onChange={(e) => {
                    const next = [...(block.verses || [])];
                    next[vIdx] = { ...next[vIdx], ajuz: e.target.value };
                    onChange({ ...block, verses: next });
                  }}
                  placeholder="الشطر الثاني (العجز)"
                  className="flex-1 w-full px-3 py-1.5 rounded-lg border border-cream-300 bg-white font-quran text-base"
                />
                {(block.verses || []).length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...block,
                        verses: (block.verses || []).filter((_, i) => i !== vIdx)
                      })
                    }
                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="block font-bold text-gray-700 mb-1">
              شرح موجز للأبيات (اختياري)
            </label>
            <textarea
              rows={2}
              value={block.explanation || ''}
              onChange={(e) =>
                onChange({ ...block, explanation: e.target.value })
              }
              placeholder="بيان مراد الناظم وربط البيت بالقاعدة..."
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/40"
            />
          </div>
        </div>
      )}

      {block.type === 'exception_and_alert' && (
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              نوع البطاقة
            </label>
            <select
              value={block.variant || 'warsh_exception'}
              onChange={(e) => onChange({ ...block, variant: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50 font-bold text-emerald-950"
            >
              <option value="warsh_exception">
                استثناء خاص برواية ورش (الأصل ⇄ المستثنى)
              </option>
              <option value="morphological_reason">
                تعليل صرفي / لغوي (الأصل والبنية ⇄ العلة الصوتية)
              </option>
              <option value="lahn_alert">
                تنبيه واحتراز من اللحن (النطق الصحيح ✓ ⇄ الخاطئ ✗)
              </option>
            </select>
          </div>

          {(block.variant || 'warsh_exception') === 'lahn_alert' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-emerald-800 mb-1">
                    النطق الصحيح ✓
                  </label>
                  <textarea
                    rows={2}
                    value={block.correct_pronunciation || ''}
                    onChange={(e) =>
                      onChange({
                        ...block,
                        correct_pronunciation: e.target.value
                      })
                    }
                    placeholder="مثال: كُنتُمْ (ترقيق الضم وتحقيق النون المرققة)"
                    className="w-full px-3 py-2 rounded-xl border border-emerald-400 bg-emerald-50/40 font-mushaf text-base"
                  />
                </div>
                <div>
                  <label className="block font-bold text-rose-700 mb-1">
                    النطق الخاطئ ✗ (اللحن الشائع)
                  </label>
                  <textarea
                    rows={2}
                    value={block.wrong_pronunciation || ''}
                    onChange={(e) =>
                      onChange({
                        ...block,
                        wrong_pronunciation: e.target.value
                      })
                    }
                    placeholder="مثال: كُونتم (إشباع الضمة واواً أو تمطيط الحركة)"
                    className="w-full px-3 py-2 rounded-xl border border-rose-300 bg-rose-50/40 font-mushaf text-base"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  التوجيه العملي (اختياري)
                </label>
                <input
                  type="text"
                  value={block.alert_note || ''}
                  onChange={(e) =>
                    onChange({ ...block, alert_note: e.target.value })
                  }
                  placeholder="تنبيه يوضح للطالب كيفية التحرز من الخطأ..."
                  className="w-full px-3 py-2 rounded-xl border border-cream-300"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  الشاهد القرآني رسماً (اختياري)
                </label>
                <input
                  type="text"
                  value={block.mushaf_example || ''}
                  onChange={(e) =>
                    onChange({ ...block, mushaf_example: e.target.value })
                  }
                  placeholder="مثال: وَإِن تَشْكُرُواْ يَرْضَهُ لَكُمْۖ"
                  className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-cream-50 font-mushaf text-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    {(block.variant || 'warsh_exception') === 'morphological_reason'
                      ? 'أصل الكلمة والبنية الصرفية'
                      : 'الأصل / القاعدة العامة'}
                  </label>
                  <textarea
                    rows={3}
                    value={block.general_rule || ''}
                    onChange={(e) =>
                      onChange({ ...block, general_rule: e.target.value })
                    }
                    placeholder="اذكر القاعدة العامة أو أصل الكلمة قبل الجزم/الإعلال..."
                    className="w-full px-3 py-2 rounded-xl border border-cream-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gold-600 mb-1">
                    {(block.variant || 'warsh_exception') === 'morphological_reason'
                      ? 'العلة الصوتية والأثر في الأداء'
                      : 'المستثنى عند ورش وسببه'}
                  </label>
                  <textarea
                    rows={3}
                    value={block.exception_rule || ''}
                    onChange={(e) =>
                      onChange({ ...block, exception_rule: e.target.value })
                    }
                    placeholder="اذكر وجه القراءة عند ورش وعلة الاستثناء..."
                    className="w-full px-3 py-2 rounded-xl border border-gold-400/60 bg-amber-50/40"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
