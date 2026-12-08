import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Eye,
  EyeOff,
  RefreshCw,
  Sparkles,
  User,
  X
} from 'lucide-react';
import { useClassroomRoster } from '../hooks/useClassroomRoster';
import { supabase } from '../lib/supabase';
import { getSurahByNumber } from '../utils/warshHelper';

export default function TeacherTadabburModal({
  isOpen,
  onClose,
  initialHalqaId = 'all',
  onUpdatedCount
}) {
  const { halqat } = useClassroomRoster(isOpen);

  const [filterHalqaId, setFilterHalqaId] = useState(initialHalqaId || 'all');
  const [viewArchive, setViewArchive] = useState(false);
  const [entries, setEntries] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [showWrittenReflection, setShowWrittenReflection] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen && initialHalqaId) {
      setFilterHalqaId(initialHalqaId);
    }
  }, [isOpen, initialHalqaId]);

  const loadEntries = useCallback(async () => {
    if (!supabase || !isOpen) return;
    setLoading(true);
    setErrorMsg('');

    let query = supabase
      .from('student_tadabbur')
      .select('*, profiles:student_id(full_name), halqat:halqa_id(name)')
      .order('created_at', { ascending: false });

    if (filterHalqaId && filterHalqaId !== 'all') {
      query = query.eq('halqa_id', filterHalqaId);
    }

    const { data, error } = await query;
    setLoading(false);

    if (error) {
      setErrorMsg(
        error.code === '42P01' || error.message?.includes('student_tadabbur')
          ? 'جدول student_tadabbur غير مُنشأ في Supabase بعد؛ نفّذ كود SQL المرفق أولاً.'
          : error.message
      );
      return;
    }

    const list = data || [];
    setEntries(list);
    if (onUpdatedCount) {
      onUpdatedCount(list.filter((x) => !x.is_presented).length);
    }
  }, [isOpen, filterHalqaId, onUpdatedCount]);

  useEffect(() => {
    if (isOpen) {
      loadEntries();
    }
  }, [isOpen, loadEntries]);

  if (!isOpen) return null;

  const visibleList = entries.filter((e) =>
    viewArchive ? e.is_presented : !e.is_presented
  );
  const selectedItem =
    visibleList.find((e) => e.id === selectedId) || visibleList[0] || null;

  async function handleMarkPresented(item) {
    if (!supabase || !item) return;
    setSaving(true);
    const { data, error } = await supabase
      .from('student_tadabbur')
      .update({
        is_presented: true,
        presented_at: new Date().toISOString()
      })
      .eq('id', item.id)
      .select('*, profiles:student_id(full_name), halqat:halqa_id(name)')
      .single();

    setSaving(false);
    if (!error && data) {
      const next = entries.map((x) => (x.id === data.id ? data : x));
      setEntries(next);
      setSelectedId(null);
      setShowWrittenReflection(false);
      if (onUpdatedCount) {
        onUpdatedCount(next.filter((x) => !x.is_presented).length);
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5 print:hidden"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-cream-50 rounded-3xl border-2 border-gold-400 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* ترويسة النافذة */}
        <div className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white px-4 sm:px-6 py-3.5 border-b-2 border-gold-400/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gold-400 text-emerald-950 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-gold-300">
                ركن «آية استوقفتني ✨» — عرض ختام الحصة
              </h3>
              <p className="text-[11px] text-emerald-100/80">
                اختر مشاركة طالب لعرض الآية بخط مصحف ورش الكبير مع إمكانية إخفاء كلامه ليُعبّر شفهياً أولاً
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={filterHalqaId}
              onChange={(e) => {
                setFilterHalqaId(e.target.value);
                setSelectedId(null);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-950 text-gold-200 border border-gold-400/40 font-bold"
            >
              <option value="all">جميع أفواجي</option>
              {halqat.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={loadEntries}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              title="تحديث المشاركات"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="m-4 bg-amber-50 border border-amber-300 text-amber-950 px-4 py-2.5 rounded-xl text-xs font-bold">
            {errorMsg}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* قائمة المشاركات */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-cream-300 text-xs font-extrabold">
              <button
                type="button"
                onClick={() => {
                  setViewArchive(false);
                  setSelectedId(null);
                }}
                className={`flex-1 py-2 rounded-lg transition ${
                  !viewArchive
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'text-gray-600 hover:text-emerald-950'
                }`}
              >
                جاهزة للعرض ({entries.filter((x) => !x.is_presented).length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewArchive(true);
                  setSelectedId(null);
                }}
                className={`flex-1 py-2 rounded-lg transition inline-flex items-center justify-center gap-1 ${
                  viewArchive
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'text-gray-600 hover:text-emerald-950'
                }`}
              >
                <Archive className="w-3.5 h-3.5" />
                <span>المؤرشفة ({entries.filter((x) => x.is_presented).length})</span>
              </button>
            </div>

            {visibleList.length === 0 ? (
              <div className="bg-white rounded-2xl border border-cream-300 p-6 text-center text-xs text-gray-500">
                {viewArchive
                  ? 'لا توجد مشاركات مؤرشفة بعد.'
                  : 'لا توجد مشاركات جديدة من الطلاب حالياً في هذه القائمة.'}
              </div>
            ) : (
              <div className="space-y-2 max-h-[55vh] overflow-y-auto">
                {visibleList.map((item) => {
                  const sObj = getSurahByNumber(item.surah_number);
                  const active = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(item.id);
                        setShowWrittenReflection(false);
                      }}
                      className={`w-full text-right p-3.5 rounded-2xl border transition space-y-1 ${
                        active
                          ? 'bg-emerald-800 text-white border-emerald-800 shadow'
                          : 'bg-white hover:bg-cream-100 text-emerald-950 border-cream-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-gold-400" />
                          <span>{item.profiles?.full_name || 'طالب العلم'}</span>
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full ${
                            active
                              ? 'bg-emerald-900 text-gold-300'
                              : 'bg-cream-100 text-emerald-900'
                          }`}
                        >
                          {sObj?.name} : {item.ayah_number}
                        </span>
                      </div>
                      <p
                        className={`font-mushaf text-sm line-clamp-1 ${
                          active ? 'text-cream-100' : 'text-gray-700'
                        }`}
                      >
                        {item.ayah_text}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* منصة العرض المكبرة للحصة */}
          <div className="lg:col-span-7">
            {selectedItem ? (
              <div className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-7 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
                  <div>
                    <span className="text-[11px] font-extrabold text-gold-600">
                      مشاركة الطالب في ختام الحصة:
                    </span>
                    <h4 className="text-base sm:text-lg font-extrabold text-emerald-950">
                      {selectedItem.profiles?.full_name || 'طالب العلم'} —{' '}
                      {getSurahByNumber(selectedItem.surah_number)?.name} (آية{' '}
                      {selectedItem.ayah_number})
                    </h4>
                  </div>

                  {selectedItem.halqat?.name && (
                    <span className="px-3 py-1 rounded-full bg-cream-100 border border-cream-300 text-xs font-bold text-emerald-900">
                      {selectedItem.halqat.name}
                    </span>
                  )}
                </div>

                {/* نص الآية بخط مصحف ورش الكبير */}
                <div className="rounded-2xl border-2 border-gold-400/70 bg-gradient-to-b from-cream-50 to-white p-5 sm:p-7 text-center">
                  <p className="font-mushaf text-2xl sm:text-4xl leading-[2.35] text-emerald-950">
                    {selectedItem.ayah_text}
                  </p>
                </div>

                {/* التوقف المكتوب مع خيار الإخفاء والإظهار */}
                {selectedItem.reflection_text && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowWrittenReflection((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-extrabold transition"
                    >
                      {showWrittenReflection ? (
                        <>
                          <EyeOff className="w-4 h-4" />
                          <span>إخفاء التوقف المكتوب</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-4 h-4" />
                          <span>إظهار كلام الطالب المكتوب</span>
                        </>
                      )}
                    </button>

                    {showWrittenReflection && (
                      <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 text-sm font-bold text-emerald-950 leading-relaxed">
                        {selectedItem.reflection_text}
                      </div>
                    )}
                  </div>
                )}

                {!selectedItem.is_presented && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleMarkPresented(selectedItem)}
                      disabled={saving}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-extrabold shadow transition disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4 text-gold-300" />
                      <span>
                        {saving ? 'جارٍ الأرشفة...' : 'تم العرض في الحصة ✓'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-cream-300 p-8 text-center text-xs text-gray-500 h-full flex items-center justify-center">
                اختر أي مشاركة من القائمة لعرض الآية بخط المصحف الكبير أمام طلاب الفوج.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
