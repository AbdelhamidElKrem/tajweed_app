import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Layers,
  Lock,
  Plus,
  Presentation,
  Printer,
  Save,
  Sparkles,
  Trash2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTajweedTags } from '../hooks/useTajweedTags';
import { useClassroomRoster } from '../hooks/useClassroomRoster';
import { useHalqaLessonProgress } from '../hooks/useHalqaLessonProgress';
import { supabase } from '../lib/supabase';
import { buildStarterCurriculum } from '../data/starterLessons';
import WarshAyahPicker from './WarshAyahPicker';
import LessonBlockRenderer from './blocks/LessonBlockRenderer';
import LessonPresenterModal from './LessonPresenterModal';
import TagManagerBar from './TagManagerBar';
import TrackManagerPanel from './TrackManagerPanel';
import SpecializedBlockEditors from './SpecializedBlockEditors';
import { wordKey } from '../utils/warshHelper';
import {
  cleanIncompleteBlockTexts,
  countIncompleteBlockTexts,
  isIncompleteLessonText
} from '../utils/lessonTextGuard';

const BLOCK_TYPES = [
  { type: 'opening_hadith', label: 'وقفة البداية / حديث نبوي (5 دقائق)' },
  { type: 'section_header', label: 'بداية فقرة درس جديدة' },
  { type: 'structured_principles', label: 'المبادئ والتعريفات والتقسيمات' },
  { type: 'imam_biography', label: 'تراجم الأئمة والسند' },
  { type: 'poetry_witness', label: 'شواهد المتون الشعرية' },
  { type: 'concept_tree', label: 'التشجير والمخططات الذهنية' },
  { type: 'makhraj_card', label: 'مخارج الحروف والرسوم التشريحية' },
  { type: 'tahrirat_matrix', label: 'جدول التحريرات والأوجه' },
  { type: 'examples_table', label: 'جدول الأمثلة والتحويل الصوتي' },
  { type: 'exception_and_alert', label: 'الاستثناءات والتعليل والتنبيهات' },
  { type: 'dual_definition', label: 'التعريف المزدوج المختصر' },
  { type: 'theory_explanation', label: 'القاعدة والشرح المنظم' },
  { type: 'video_lesson', label: 'فيديو تعليمي (YouTube)' },
  { type: 'reveal_cards', label: 'بطاقات كشف المفاهيم' },
  { type: 'annotated_verses', label: 'تشريح الآيات (نقاط مضيئة)' },
  { type: 'stopping_simulator', label: 'محاكي الوصل والوقف' },
  { type: 'surah_discovery_lab', label: 'مختبر اكتشاف الحكم' },
  { type: 'multi_rule_board', label: 'لوحة التلوين المتعدد' },
  { type: 'interactive_quiz', label: 'تمرين تفاعلي (اختيار / استخراج)' },
  { type: 'quick_quiz', label: 'اختبر فهمك السريع' }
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
    case 'section_header':
      return {
        id,
        type,
        section_number: 1,
        title: '',
        subtitle: ''
      };
    case 'structured_principles':
      return {
        id,
        type,
        title: '',
        term_subtitle: '',
        linguistic_def: '',
        technical_def: '',
        principles_title: '',
        principles: [{ title: '', summary: '', details: '' }],
        conditions_title: 'الحروف / الشروط',
        mnemonic_phrase: '',
        letters_or_badges: []
      };
    case 'imam_biography':
      return {
        id,
        type,
        title: 'سلسلة السند وتراجم الأئمة',
        subtitle: '',
        chain: [{ name: '', role_or_note: '' }],
        imams: [
          {
            name: '',
            birth_death: '',
            teachers_students: '',
            virtues: ''
          }
        ]
      };
    case 'concept_tree':
      return {
        id,
        type,
        title: 'التشجير والمخطط الذهني',
        subtitle: '',
        root_title: '',
        root_subtitle: '',
        branches: [
          { title: '', subtitle: '', badge: '', items: [] },
          { title: '', subtitle: '', badge: '', items: [] }
        ]
      };
    case 'makhraj_card':
      return {
        id,
        type,
        title: '',
        general_makhraj: '',
        specific_makhraj: '',
        nickname: '',
        letters: [],
        image_url: '',
        articulation_note: ''
      };
    case 'tahrirat_matrix':
      return {
        id,
        type,
        title: 'جدول التحريرات والأوجه المقروء بها',
        subtitle: '',
        ayah_example: '',
        allowed_ways_count: '',
        columns: [
          'مد البدل',
          'ذوات الياء',
          'اللين المهموز / العارض',
          'الحكم والوجه المقروء به'
        ],
        rows: [{ cells: ['', '', '', ''], is_preferred: false, note: '' }],
        preferred_summary: ''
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
    case 'quick_quiz':
      return {
        id,
        type,
        title: 'اختبر فهمك السريع',
        question: '',
        options: ['', '', ''],
        correct_index: 0,
        explanation: ''
      };
    case 'opening_hadith':
      return {
        id,
        type,
        title: 'وقفة البداية مع القرآن',
        hadith_text: '',
        narrator_source: '',
        takeaways: ['', '']
      };
    default:
      return { id, type };
  }
}

export default function LessonBuilder({
  isMushafOpen = false,
  onOpenMushaf,
  activeStudentId = '',
  onSelectActiveStudent,
  isScreenShareMode = false
}) {
  const { user, role } = useAuth();
  const isAdmin = role === 'admin';
  const { allTags, customTags, addCustomTag, deleteCustomTag, reloadTags } =
    useTajweedTags();
  const { halqat } = useClassroomRoster(true);

  const [tracks, setTracks] = useState([]);
  const [supportsTracks, setSupportsTracks] = useState(true);
  const [selectedTrackFilter, setSelectedTrackFilter] = useState('all');
  const [trackingHalqaId, setTrackingHalqaId] = useState('');
  const [teachersList, setTeachersList] = useState([]);
  const [cloneTeacherId, setCloneTeacherId] = useState('');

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

  const {
    completedSectionIds,
    lastTaughtAt,
    toggleSectionCompleted,
    reloadProgress
  } = useHalqaLessonProgress(trackingHalqaId, draft?.id);

  useEffect(() => {
    if (!trackingHalqaId && halqat.length > 0) {
      setTrackingHalqaId(halqat[0].id);
    }
  }, [halqat, trackingHalqaId]);

  async function loadTracks() {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('course_tracks')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      if (
        error.code === '42P01' ||
        error.message?.includes('course_tracks')
      ) {
        setSupportsTracks(false);
      }
      return;
    }

    setSupportsTracks(true);
    if (data) setTracks(data);
  }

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
    loadTracks();
    loadLessons();
    if (supabase && isAdmin) {
      supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('role', 'teacher')
        .order('full_name', { ascending: true })
        .then(({ data }) => {
          if (data) setTeachersList(data);
        });
    }
  }, [isAdmin]);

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

    const { tracks: seedTracks, lessons: seedLessons } =
      buildStarterCurriculum();

    const trackIdByKey = {};
    let tracksReady = supportsTracks;

    if (tracksReady) {
      const { data: existingTracks, error: trCheckErr } = await supabase
        .from('course_tracks')
        .select('*');

      if (trCheckErr) {
        tracksReady = false;
        setSupportsTracks(false);
      } else {
        const byTitle = {};
        (existingTracks || []).forEach((t) => {
          byTitle[t.title] = t;
        });

        for (const st of seedTracks) {
          if (byTitle[st.title]) {
            trackIdByKey[st.key] = byTitle[st.title].id;
          } else {
            const { data: createdTr } = await supabase
              .from('course_tracks')
              .insert({
                teacher_id: user.id,
                title: st.title,
                description: st.description,
                icon: st.icon,
                visibility: st.visibility,
                sort_order: st.sort_order
              })
              .select()
              .single();
            if (createdTr) trackIdByKey[st.key] = createdTr.id;
          }
        }
      }
    }

    const existingByTitle = {};
    lessons.forEach((l) => {
      existingByTitle[l.title] = l;
    });

    const toInsert = seedLessons
      .filter((s) => !existingByTitle[s.title])
      .map((s) => {
        const base = {
          title: s.title,
          description: s.description,
          order_index: s.order_index,
          is_published: s.is_published,
          blocks: s.blocks,
          created_by: user.id
        };
        if (tracksReady) {
          base.track_id = trackIdByKey[s.track_key] || null;
          base.visibility = s.visibility || 'halqa_only';
          base.target_halqa_ids = s.target_halqa_ids || [];
        }
        return base;
      });

    // ربط الدروس التمهيدية السابقة بالمسارات تلقائياً إذا كانت بدون مسار
    if (tracksReady) {
      for (const s of seedLessons) {
        const ex = existingByTitle[s.title];
        if (ex && !ex.track_id && trackIdByKey[s.track_key]) {
          await supabase
            .from('lessons')
            .update({
              track_id: trackIdByKey[s.track_key],
              visibility: s.visibility || 'halqa_only'
            })
            .eq('id', ex.id);
        }
      }
    }

    if (toInsert.length === 0) {
      setSeeding(false);
      await loadTracks();
      await loadLessons();
      setMessage(
        `المسارات وأبواب المقرر (${seedLessons.length} درساً وباباً) مهيّأة ومحدّثة بالفعل.`
      );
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
      await loadTracks();
      await loadLessons();
      await reloadTags();
      setMessage(
        `تمت تهيئة ${data.length} درساً وباباً ضمن مساري «الدروس العامة» و«مقرر رواية ورش (الأزرق)» بنجاح!`
      );
    }
  }

  async function handleCreateNewLesson() {
    if (!supabase || !user) return;
    const nextOrder = lessons.length + 1;
    const defaultTrackId =
      selectedTrackFilter !== 'all' && selectedTrackFilter !== 'public'
        ? selectedTrackFilter
        : tracks[0]?.id || null;

    const payload = {
      title: `درس جديد ${nextOrder}`,
      description: '',
      order_index: nextOrder,
      blocks: [createEmptyBlock('section_header'), createEmptyBlock('structured_principles')],
      is_published: false,
      created_by: user.id
    };

    if (supportsTracks) {
      payload.track_id = defaultTrackId;
      payload.visibility =
        selectedTrackFilter === 'public' ? 'public' : 'halqa_only';
      payload.target_halqa_ids = [];
    }

    const { data, error } = await supabase
      .from('lessons')
      .insert(payload)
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

    const payload = {
      title: draft.title,
      description: draft.description,
      order_index: Number(draft.order_index) || 1,
      blocks: draft.blocks || [],
      is_published: Boolean(draft.is_published),
      updated_at: new Date().toISOString()
    };

    if (supportsTracks) {
      payload.track_id = draft.track_id || null;
      payload.visibility = draft.visibility || 'halqa_only';
      payload.target_halqa_ids = Array.isArray(draft.target_halqa_ids)
        ? draft.target_halqa_ids
        : [];
    }

    const { data, error } = await supabase
      .from('lessons')
      .update(payload)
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

  async function handleCloneLesson(targetTeacherId = '') {
    if (!supabase || !user || !draft) return;
    setSaving(true);
    setMessage('');

    const targetOwner = targetTeacherId || user.id;
    const targetTeacherObj = teachersList.find((t) => t.id === targetTeacherId);

    const payload = {
      title: targetTeacherObj
        ? `${draft.title} (نسخة أ. ${targetTeacherObj.full_name})`
        : `${draft.title} (نسخة)`,
      description: draft.description || '',
      order_index: Number(draft.order_index) || lessons.length + 1,
      blocks: structuredClone(draft.blocks || []),
      is_published: false,
      created_by: targetOwner
    };

    if (supportsTracks) {
      payload.track_id = draft.track_id || null;
      payload.visibility = draft.visibility || 'halqa_only';
      payload.target_halqa_ids = Array.isArray(draft.target_halqa_ids)
        ? draft.target_halqa_ids
        : [];
    }

    const { data, error } = await supabase
      .from('lessons')
      .insert(payload)
      .select()
      .single();

    setSaving(false);
    if (error) {
      setMessage(`تعذر استنساخ الدرس: ${error.message}`);
      return;
    }

    if (data) {
      setLessons((prev) =>
        [...prev, data].sort((a, b) => a.order_index - b.order_index)
      );
      selectLesson(data);
      setMessage(
        targetTeacherObj
          ? `تم استنساخ نسخة مستقلة للأستاذ «${targetTeacherObj.full_name}» دون المساس بالأصل.`
          : 'تم استنساخ نسخة مستقلة من الدرس للتعديل الحر دون المساس بالأصل.'
      );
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

  const tracksById = useMemo(() => {
    const map = {};
    tracks.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, [tracks]);

  const filteredLessons = useMemo(() => {
    if (selectedTrackFilter === 'all') return lessons;
    if (selectedTrackFilter === 'unassigned') {
      return lessons.filter((l) => !l.track_id);
    }
    return lessons.filter((l) => l.track_id === selectedTrackFilter);
  }, [lessons, selectedTrackFilter]);

  const activeHalqaObj = useMemo(
    () => halqat.find((h) => h.id === trackingHalqaId) || null,
    [halqat, trackingHalqaId]
  );

  const draftSectionsCount = useMemo(
    () => (draft?.blocks || []).filter((b) => b.type === 'section_header').length,
    [draft?.blocks]
  );

  function toggleDraftTargetHalqa(halqaId) {
    setDraft((prev) => {
      if (!prev) return prev;
      const cur = Array.isArray(prev.target_halqa_ids)
        ? prev.target_halqa_ids
        : [];
      const next = cur.includes(halqaId)
        ? cur.filter((id) => id !== halqaId)
        : [...cur, halqaId];
      return { ...prev, target_halqa_ids: next };
    });
  }

  if (isScreenShareMode) {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border-2 border-emerald-800/30 p-3.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
            <Layers className="w-4 h-4 text-emerald-800 shrink-0" />
            <span className="text-xs font-extrabold text-emerald-950 shrink-0">
              الدرس الحالي:
            </span>
            <select
              value={selectedLessonId || ''}
              onChange={(e) => {
                const chosen = lessons.find((l) => l.id === e.target.value);
                if (chosen) selectLesson(chosen);
              }}
              className="flex-1 min-w-[200px] max-w-md px-3 py-1.5 rounded-xl border border-cream-300 bg-cream-50 text-xs font-bold text-emerald-950"
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.order_index}. {l.title}
                </option>
              ))}
            </select>
          </div>

          {draft && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPresentingLesson(draft)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 text-xs font-extrabold shadow-sm transition"
              >
                <Presentation className="w-4 h-4" />
                <span>عرض ملء الشاشة</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 border border-cream-300 text-xs font-bold transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>حفظ كـ PDF</span>
              </button>
            </div>
          )}
        </div>

        {draft ? (
          <div className="space-y-4 printable-lesson-area">
            <div className="bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm">
              <h3 className="text-lg sm:text-xl font-extrabold text-emerald-950">
                {draft.title}
              </h3>
              {draft.description && (
                <p className="text-xs sm:text-sm text-gray-600 mt-1">
                  {draft.description}
                </p>
              )}
            </div>

            {(draft.blocks || []).map((blk) => (
              <LessonBlockRenderer
                key={blk.id}
                block={blk}
                isPresentation={blk.type === 'opening_hadith'}
                isSectionCompleted={
                  blk.type === 'section_header' &&
                  completedSectionIds.includes(blk.id)
                }
                activeHalqaName={activeHalqaObj?.name || ''}
                onToggleSectionCompleted={() => toggleSectionCompleted(blk.id)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-cream-300 p-8 text-center text-xs text-gray-500">
            لا توجد دروس مهيأة بعد؛ أخرج من وضع الشرح ثم هيئ الدروس في الاستوديو.
          </div>
        )}

        <LessonPresenterModal
          isOpen={Boolean(presentingLesson)}
          onClose={() => {
            setPresentingLesson(null);
            reloadProgress();
          }}
          lesson={presentingLesson}
          isMushafOpen={isMushafOpen}
          onOpenMushaf={onOpenMushaf}
          activeStudentId={activeStudentId}
          onSelectActiveStudent={onSelectActiveStudent}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* شريط أدوات الاستوديو العلوي */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 print:hidden">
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
              {seeding ? 'جارٍ التهيئة...' : 'تهيئة المسارات والمقرر الجاهز'}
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

      <TrackManagerPanel
        tracks={tracks}
        supportsTracks={supportsTracks}
        onTracksChanged={async () => {
          await loadTracks();
          await loadLessons();
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* قائمة الدروس */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-cream-200">
            <span className="text-xs font-extrabold text-gray-500">
              قائمة الدروس ({filteredLessons.length})
            </span>
            {tracks.length > 0 && (
              <select
                value={selectedTrackFilter}
                onChange={(e) => setSelectedTrackFilter(e.target.value)}
                className="max-w-[60%] px-2 py-1 rounded-lg border border-cream-300 bg-cream-50 text-[11px] font-bold text-emerald-950"
              >
                <option value="all">كل المسارات ({lessons.length})</option>
                {tracks.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.title}
                  </option>
                ))}
                <option value="unassigned">غير مصنفة في مسار</option>
              </select>
            )}
          </div>

          {filteredLessons.length === 0 ? (
            <p className="text-xs text-gray-500 bg-cream-50 p-3 rounded-xl">
              لا توجد دروس مطابقة للتصفية الحالية. اضغط على «تهيئة المسارات والمقرر الجاهز» أو أنشئ درساً جديداً.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-[65vh] overflow-y-auto">
              {filteredLessons.map((lesson) => {
                const tr = lesson.track_id ? tracksById[lesson.track_id] : null;
                const isPublicLesson =
                  (lesson.visibility || tr?.visibility) === 'public';
                const sectionsCount = (lesson.blocks || []).filter(
                  (b) => b.type === 'section_header'
                ).length;

                return (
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
                        className={`flex flex-wrap items-center gap-1.5 text-[10px] mt-1 ${
                          selectedLessonId === lesson.id
                            ? 'text-emerald-100'
                            : 'text-gray-500'
                        }`}
                      >
                        <span>{(lesson.blocks || []).length} قوالب</span>
                        {sectionsCount > 0 && <span>• {sectionsCount} فقرات</span>}
                        <span>
                          • {lesson.is_published ? 'منشور' : 'مسودة'}
                        </span>
                        {supportsTracks && (
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-bold ${
                              selectedLessonId === lesson.id
                                ? 'bg-emerald-900/60 text-gold-300'
                                : isPublicLesson
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {isPublicLesson ? (
                              <>
                                <Globe className="w-2.5 h-2.5" />
                                <span>للعموم</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-2.5 h-2.5" />
                                <span>للأفواج</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      {tr && (
                        <div
                          className={`text-[10px] mt-0.5 truncate ${
                            selectedLessonId === lesson.id
                              ? 'text-gold-300'
                              : 'text-emerald-800/80'
                          }`}
                        >
                          المسار: {tr.title}
                        </div>
                      )}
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
                );
              })}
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

                <div className="text-xs">
                  <label className="block font-bold text-gray-700 mb-1">
                    وصف موجز للدرس (اختياري)
                  </label>
                  <input
                    type="text"
                    value={draft.description || ''}
                    onChange={(e) =>
                      setDraft({ ...draft, description: e.target.value })
                    }
                    placeholder="ملخص قصير لأهداف الدرس ومحاوره..."
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/40 text-emerald-950"
                  />
                </div>

                {supportsTracks && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs pt-2 border-t border-cream-200">
                    <div className="sm:col-span-6">
                      <label className="block font-bold text-gray-700 mb-1">
                        المسار التعليمي (Track)
                      </label>
                      <select
                        value={draft.track_id || ''}
                        onChange={(e) => {
                          const nextTrackId = e.target.value || null;
                          const matchedTrack = tracks.find(
                            (t) => t.id === nextTrackId
                          );
                          setDraft({
                            ...draft,
                            track_id: nextTrackId,
                            visibility: matchedTrack
                              ? matchedTrack.visibility
                              : draft.visibility || 'halqa_only'
                          });
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50 font-bold text-emerald-950"
                      >
                        <option value="">بدون مسار محدد</option>
                        {tracks.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-6">
                      <label className="block font-bold text-gray-700 mb-1">
                        صلاحية النشر والظهور
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, visibility: 'public' })
                          }
                          className={`py-2 px-2.5 rounded-xl font-bold border flex items-center justify-center gap-1 transition ${
                            (draft.visibility || 'halqa_only') === 'public'
                              ? 'bg-emerald-800 text-white border-emerald-800'
                              : 'bg-cream-50 text-gray-700 border-cream-300 hover:bg-cream-100'
                          }`}
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>متاح للعموم</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, visibility: 'halqa_only' })
                          }
                          className={`py-2 px-2.5 rounded-xl font-bold border flex items-center justify-center gap-1 transition ${
                            (draft.visibility || 'halqa_only') === 'halqa_only'
                              ? 'bg-amber-100 text-amber-950 border-amber-400'
                              : 'bg-cream-50 text-gray-700 border-cream-300 hover:bg-cream-100'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>الأفواج فقط</span>
                        </button>
                      </div>
                    </div>

                    {(draft.visibility || 'halqa_only') === 'halqa_only' &&
                      halqat.length > 0 && (
                        <div className="sm:col-span-12 bg-cream-50 border border-cream-300 rounded-xl p-2.5 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-emerald-950">
                              تخصيص أفواج محددة (اتركه فارغاً ليشمل كل الأفواج المعتمدة):
                            </span>
                            {(draft.target_halqa_ids || []).length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft({ ...draft, target_halqa_ids: [] })
                                }
                                className="text-[11px] font-bold text-emerald-800 hover:underline"
                              >
                                السماح لكل الأفواج
                              </button>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {halqat.map((h) => {
                              const selected = (
                                draft.target_halqa_ids || []
                              ).includes(h.id);
                              return (
                                <button
                                  key={h.id}
                                  type="button"
                                  onClick={() => toggleDraftTargetHalqa(h.id)}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
                                    selected
                                      ? 'bg-emerald-800 text-white border-emerald-800'
                                      : 'bg-white text-gray-700 border-cream-300 hover:bg-cream-100'
                                  }`}
                                >
                                  {h.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                  </div>
                )}

                {halqat.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-cream-200 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-emerald-950">
                        تتبع فقرات الفوج:
                      </span>
                      <select
                        value={trackingHalqaId}
                        onChange={(e) => setTrackingHalqaId(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl border border-cream-300 bg-cream-50 font-bold text-emerald-950"
                      >
                        {halqat.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {draftSectionsCount > 0 && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                        <span>
                          {completedSectionIds.length} / {draftSectionsCount} فقرات مشروحة
                        </span>
                        {lastTaughtAt && (
                          <span className="text-[10px] text-emerald-700/80">
                            ({new Date(lastTaughtAt).toLocaleDateString('ar-MA')})
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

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
                    <button
                      type="button"
                      onClick={() => {
                        if (!previewMode) setPreviewMode(true);
                        setTimeout(() => window.print(), 100);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 text-xs font-bold border border-cream-300"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>طباعة / حفظ كـ PDF</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAdmin && teachersList.length > 0 && (
                      <select
                        value={cloneTeacherId}
                        onChange={(e) => setCloneTeacherId(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl border border-cream-300 bg-cream-50 text-xs font-bold text-emerald-950"
                        title="اختيار الأستاذ لنسخ الدرس له"
                      >
                        <option value="">نسخ لحسابي الشخصي</option>
                        {teachersList.map((t) => (
                          <option key={t.id} value={t.id}>
                            نسخ للأستاذ: {t.full_name}
                          </option>
                        ))}
                      </select>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCloneLesson(cloneTeacherId)}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 border border-cream-300 text-xs font-bold transition disabled:opacity-50"
                      title="استنساخ الدرس دون المساس بالنسخة الأصلية"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>استنساخ الدرس</span>
                    </button>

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
                <div className="space-y-4 printable-lesson-area">
                  <div className="hidden print:block border-b-2 border-emerald-900 pb-3 mb-4">
                    <h2 className="text-xl font-extrabold text-emerald-950">
                      {draft.title}
                    </h2>
                    {draft.description && (
                      <p className="text-xs text-gray-700 mt-1">
                        {draft.description}
                      </p>
                    )}
                  </div>
                  {(draft.blocks || []).map((blk) => (
                    <LessonBlockRenderer
                      key={blk.id}
                      block={blk}
                      isPresentation={false}
                      isSectionCompleted={
                        blk.type === 'section_header' &&
                        completedSectionIds.includes(blk.id)
                      }
                      activeHalqaName={activeHalqaObj?.name || ''}
                      onToggleSectionCompleted={() =>
                        toggleSectionCompleted(blk.id)
                      }
                    />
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
                      isSectionCompleted={
                        blk.type === 'section_header' &&
                        completedSectionIds.includes(blk.id)
                      }
                      activeHalqaName={activeHalqaObj?.name || ''}
                      onToggleSectionCompleted={() =>
                        toggleSectionCompleted(blk.id)
                      }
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
        onClose={() => {
          setPresentingLesson(null);
          reloadProgress();
        }}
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
  onMove,
  isSectionCompleted = false,
  activeHalqaName = '',
  onToggleSectionCompleted
}) {
  const typeLabel =
    BLOCK_TYPES.find((t) => t.type === block.type)?.label || block.type;
  const [bulkPoetryOpen, setBulkPoetryOpen] = useState(false);
  const [bulkPoetryText, setBulkPoetryText] = useState('');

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
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...block,
                    columns: [
                      'الحرف',
                      'مثال من كلمة',
                      'مثال من كلمتين',
                      'مع التنوين',
                      'النطق الفعلي'
                    ],
                    mushaf_columns: [1, 2, 3, 4],
                    pronunciation_col_index: 4,
                    rows: (block.rows || [{ cells: [] }]).map((r) => ({
                      cells: [0, 1, 2, 3, 4].map((i) => r.cells?.[i] || '')
                    }))
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-gold-100 hover:bg-gold-200 text-emerald-950 font-bold border border-gold-400"
              >
                قالب ٥ أعمدة (التحويل الصوتي)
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
                صفوف الأمثلة ({(block.rows || []).length}) — ضع موضع الحكم بين [أقواس] للتمييز الذهبي أو {'{أقواس}'} للتمييز الأخضر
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-gray-700">
                الأبيات الشعرية ({(block.verses || []).length} بيت — غير محدود)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBulkPoetryOpen((v) => !v)}
                  className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold border border-amber-300"
                >
                  {bulkPoetryOpen ? 'إغلاق اللصق المتعدد' : 'لصق قصيدة كاملة دفعة واحدة'}
                </button>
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
            </div>

            {bulkPoetryOpen && (
              <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-3 space-y-2">
                <p className="text-[11px] font-bold text-amber-950">
                  الصق الأبيات (كل بيت في سطر، وافصل الصدر عن العجز بعلامة | أو ... أو ::):
                </p>
                <textarea
                  rows={4}
                  value={bulkPoetryText}
                  onChange={(e) => setBulkPoetryText(e.target.value)}
                  placeholder="مثال:&#10;إن مبادي كل فن عشرة | الحد والموضوع ثم الثمرة"
                  className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white font-quran text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const parsed = bulkPoetryText
                        .split(/\r?\n/)
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .map((line) => {
                          const parts = line
                            .split(/\s*(?:\||::|\.\.\.|—)\s*/)
                            .filter(Boolean);
                          return {
                            sadr: parts[0] || '',
                            ajuz: parts.slice(1).join(' ') || ''
                          };
                        });
                      if (parsed.length > 0) {
                        const existingNonEmpty = (block.verses || []).filter(
                          (v) => (v.sadr || '').trim() || (v.ajuz || '').trim()
                        );
                        onChange({
                          ...block,
                          verses: [...existingNonEmpty, ...parsed]
                        });
                        setBulkPoetryText('');
                        setBulkPoetryOpen(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-800 text-white font-bold"
                  >
                    استيراد الأبيات إلى اللوحة
                  </button>
                </div>
              </div>
            )}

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

      <SpecializedBlockEditors
        block={block}
        onChange={onChange}
        isSectionCompleted={isSectionCompleted}
        activeHalqaName={activeHalqaName}
        onToggleSectionCompleted={onToggleSectionCompleted}
      />
    </div>
  );
}
