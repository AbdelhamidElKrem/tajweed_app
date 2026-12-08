import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, FileText, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTajweedTags } from '../hooks/useTajweedTags';
import { supabase } from '../lib/supabase';
import warshQuran from '../data/warsh_quran.json';
import { getRuleByCategory } from '../data/tajweedRules';
import WarshMushafViewer from './WarshMushafViewer';
import SurahAudioPlayer from './SurahAudioPlayer';
import MushafPdfModal from './MushafPdfModal';

export default function StudentCorrectionsView() {
  const { user } = useAuth();
  const { customTags } = useTajweedTags();

  const [corrections, setCorrections] = useState([]);
  const [filter, setFilter] = useState('active'); // 'all' | 'active' | 'resolved'
  const [showHighlights, setShowHighlights] = useState(true);
  const [surahNumber, setSurahNumber] = useState(1);
  const [focusedAyah, setFocusedAyah] = useState(null);
  const [playingAyah, setPlayingAyah] = useState(null);
  const [isPdfOpen, setIsPdfOpen] = useState(false);

  const currentSurah = useMemo(
    () => warshQuran.surahs.find((s) => s.number === surahNumber) || warshQuran.surahs[0],
    [surahNumber]
  );

  // جلب تنبيهات الطالب + تفعيل Supabase Realtime للتحديث اللحظي أثناء الحصة
  useEffect(() => {
    if (!supabase || !user) return;

    async function fetchMyCorrections() {
      const { data, error } = await supabase
        .from('student_corrections')
        .select('*')
        .eq('student_id', user.id)
        .order('surah_number', { ascending: true })
        .order('ayah_number', { ascending: true });

      if (!error && data) {
        setCorrections(data);
        if (data.length > 0) {
          setSurahNumber(Number(data[0].surah_number));
          setFocusedAyah(Number(data[0].ayah_number));
        }
      }
    }

    fetchMyCorrections();

    const channel = supabase
      .channel(`student-corrections-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_corrections',
          filter: `student_id=eq.${user.id}`
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setCorrections((prev) => [...prev, payload.new]);
          } else if (payload.eventType === 'UPDATE') {
            setCorrections((prev) =>
              prev.map((c) => (c.id === payload.new.id ? payload.new : c))
            );
          } else if (payload.eventType === 'DELETE') {
            setCorrections((prev) => prev.filter((c) => c.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const filteredCorrections = useMemo(() => {
    return corrections
      .filter((c) => {
        if (filter === 'active') return !c.is_resolved;
        if (filter === 'resolved') return c.is_resolved;
        return true;
      })
      .sort(
        (a, b) =>
          Number(a.surah_number) - Number(b.surah_number) ||
          Number(a.ayah_number) - Number(b.ayah_number)
      );
  }, [corrections, filter]);

  return (
    <div className="space-y-5">
      {/* شريط التحكم العلوي للطالب */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHighlights((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm transition ${
              showHighlights
                ? 'bg-emerald-800 hover:bg-emerald-900 text-white'
                : 'bg-gold-400 hover:bg-gold-500 text-emerald-950'
            }`}
          >
            {showHighlights ? (
              <>
                <EyeOff className="w-4 h-4" />
                <span>إخفاء تصحيح الأستاذ (اختبار ذاتي)</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                <span>إظهار تصحيح الأستاذ</span>
              </>
            )}
          </button>

          <span className="text-xs text-gray-500 hidden sm:inline">
            {showHighlights
              ? 'الكلمات الملونة ظاهرة للمراجعة'
              : 'التلوين مخفي — اختبر قراءتك للموضع وحدك'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsPdfOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 border border-gold-400/50 text-emerald-950 text-xs font-bold transition"
        >
          <FileText className="w-4 h-4 text-gold-600" />
          <span>مصحف المدينة (PDF المرجعي)</span>
        </button>
      </div>

      {/* مشغل التلاوة الصوتية */}
      <SurahAudioPlayer
        surahNumber={surahNumber}
        surahName={currentSurah.name}
        activeAyah={playingAyah}
        onClearActiveAyah={() => setPlayingAyah(null)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* قائمة تنبيهات الطالب مرتبة بالسورة والآية */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-cream-300 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-emerald-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-gold-600" />
              <span>سجل تصحيح التلاوة</span>
            </h3>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-cream-100 text-emerald-900">
              {filteredCorrections.length}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-cream-100 p-1 rounded-xl text-xs font-bold">
            {[
              { id: 'active', label: 'تحتاج مراجعة' },
              { id: 'resolved', label: 'تم إتقانها' },
              { id: 'all', label: 'الكل' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  filter === tab.id
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'text-gray-600 hover:text-emerald-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredCorrections.length === 0 ? (
            <p className="text-xs text-gray-500 bg-cream-50 p-4 rounded-xl text-center">
              لا توجد ملاحظات في هذا القسم حالياً.
            </p>
          ) : (
            <div className="max-h-[55vh] overflow-y-auto space-y-2">
              {filteredCorrections.map((c) => {
                const rule = getRuleByCategory(c.rule_category, customTags);
                const surahObj = warshQuran.surahs.find(
                  (s) => s.number === Number(c.surah_number)
                );
                const isActiveItem =
                  surahNumber === Number(c.surah_number) &&
                  focusedAyah === Number(c.ayah_number);

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSurahNumber(Number(c.surah_number));
                      setFocusedAyah(Number(c.ayah_number));
                    }}
                    className={`w-full text-right p-3 rounded-xl border text-xs space-y-1.5 transition ${
                      isActiveItem
                        ? 'border-emerald-800 bg-emerald-50/70 ring-1 ring-emerald-800/30'
                        : 'border-cream-300 bg-cream-50/50 hover:bg-cream-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-950">
                        {surahObj?.name || `سورة ${c.surah_number}`} — آية {c.ayah_number}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                        style={{ backgroundColor: c.highlight_color || rule.color }}
                      >
                        {rule.shortLabel}
                      </span>
                    </div>

                    {c.teacher_note && (
                      <p className="text-[11px] text-gray-700 leading-relaxed">
                        {c.teacher_note}
                      </p>
                    )}

                    {c.is_resolved && (
                      <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>أكد الأستاذ إتقان هذا الموضع</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* المصحف النصي التفاعلي */}
        <div className="lg:col-span-8">
          <WarshMushafViewer
            surahNumber={surahNumber}
            onSelectSurah={(num) => {
              setSurahNumber(num);
              setFocusedAyah(null);
            }}
            corrections={corrections}
            showHighlights={showHighlights}
            interactiveMode="view"
            focusedAyah={focusedAyah}
            customTags={customTags}
            onClickCorrection={(c) => setFocusedAyah(Number(c.ayah_number))}
            playingAyah={playingAyah}
            onPlayAyah={(sNum, aNum) =>
              setPlayingAyah({ surahNumber: sNum, ayahNumber: aNum, triggerId: Date.now() })
            }
          />
        </div>
      </div>

      <MushafPdfModal isOpen={isPdfOpen} onClose={() => setIsPdfOpen(false)} />
    </div>
  );
}
