import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Radar, RefreshCw, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getRuleByCategory } from '../data/tajweedRules';
import { useTajweedTags } from '../hooks/useTajweedTags';
import { getSurahByNumber } from '../utils/warshHelper';

export default function TeacherAnalyticsPanel() {
  const { customTags } = useTajweedTags();
  const [halqat, setHalqat] = useState([]);
  const [selectedHalqaId, setSelectedHalqaId] = useState('all');
  const [students, setStudents] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [progressRows, setProgressRows] = useState([]);
  const [correctionRows, setCorrectionRows] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = useCallback(async () => {
    if (!supabase) return;
    setRefreshing(true);
    const [
      { data: hRows },
      { data: sRows },
      { data: lRows },
      { data: pRows },
      { data: cRows }
    ] = await Promise.all([
      supabase.from('halqat').select('*').order('created_at', { ascending: true }),
      supabase
        .from('profiles')
        .select('id, full_name, halqa_id')
        .eq('role', 'student')
        .order('full_name', { ascending: true }),
      supabase.from('lessons').select('id, title').eq('is_published', true),
      supabase.from('student_progress').select('*'),
      supabase.from('student_corrections').select('*')
    ]);

    if (hRows) setHalqat(hRows);
    if (sRows) setStudents(sRows);
    if (lRows) setLessons(lRows);
    if (pRows) setProgressRows(pRows);
    if (cRows) setCorrectionRows(cRows);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const filteredStudents = useMemo(() => {
    if (selectedHalqaId === 'all') return students;
    return students.filter((s) => s.halqa_id === selectedHalqaId);
  }, [students, selectedHalqaId]);

  const studentIdSet = useMemo(
    () => new Set(filteredStudents.map((s) => s.id)),
    [filteredStudents]
  );

  // رادار الأخطاء الشائعة في الفوج المحدد
  const errorRadar = useMemo(() => {
    const counts = {};
    const surahCounts = {};

    correctionRows
      .filter((c) => studentIdSet.has(c.student_id) && !c.is_resolved)
      .forEach((c) => {
        counts[c.rule_category] = (counts[c.rule_category] || 0) + 1;
        surahCounts[c.surah_number] = (surahCounts[c.surah_number] || 0) + 1;
      });

    const rulesRanked = Object.entries(counts)
      .map(([category, count]) => ({
        category,
        count,
        rule: getRuleByCategory(category, customTags)
      }))
      .sort((a, b) => b.count - a.count);

    const maxCount = rulesRanked[0]?.count || 1;

    const topSurahs = Object.entries(surahCounts)
      .map(([num, count]) => ({
        surah: getSurahByNumber(Number(num)),
        count
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    return { rulesRanked, maxCount, topSurahs };
  }, [correctionRows, studentIdSet, customTags]);

  return (
    <div className="space-y-5">
      {/* فلتر الفوج */}
      <div className="bg-white rounded-2xl border border-cream-300 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
          <BarChart3 className="w-5 h-5 text-emerald-800" />
          <span>لوحة متابعة الأفواج ورادار الأخطاء الشائعة</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Users className="w-4 h-4 text-emerald-800" />
          <select
            value={selectedHalqaId}
            onChange={(e) => setSelectedHalqaId(e.target.value)}
            className="bg-cream-50 border border-cream-300 rounded-xl px-3 py-1.5 font-bold text-emerald-950"
          >
            <option value="all">جميع الأفواج ({students.length} طالب)</option>
            {halqat.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadAnalytics}
            disabled={refreshing}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* جدول متابعة الطلاب */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-cream-300 p-4 sm:p-5 shadow-sm overflow-x-auto">
          <h3 className="text-sm font-extrabold text-emerald-950 mb-3">
            إنجاز الطلاب في المسار التعليمي والتمارين
          </h3>

          {filteredStudents.length === 0 ? (
            <p className="text-xs text-gray-500 bg-cream-50 p-4 rounded-xl">
              لا يوجد طلاب في هذا الفوج لعرض بياناتهم.
            </p>
          ) : (
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-cream-300 text-gray-500">
                  <th className="py-2.5 px-2">الطالب</th>
                  <th className="py-2.5 px-2">الدروس المكتملة</th>
                  <th className="py-2.5 px-2">معدل التمارين</th>
                  <th className="py-2.5 px-2">أخطاء تحتاج مراجعة</th>
                  <th className="py-2.5 px-2">مواضع متقنة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {filteredStudents.map((st) => {
                  const stProg = progressRows.filter(
                    (p) => p.student_id === st.id && p.is_completed
                  );
                  const scores = stProg
                    .map((p) => p.quiz_score)
                    .filter((v) => v !== null && v !== undefined);
                  const avgScore =
                    scores.length > 0
                      ? `${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%`
                      : '—';

                  const stCorr = correctionRows.filter(
                    (c) => c.student_id === st.id
                  );
                  const activeErrors = stCorr.filter((c) => !c.is_resolved).length;
                  const resolvedErrors = stCorr.filter((c) => c.is_resolved).length;

                  return (
                    <tr key={st.id} className="hover:bg-cream-50/70">
                      <td className="py-3 px-2 font-bold text-emerald-950">
                        {st.full_name}
                      </td>
                      <td className="py-3 px-2">
                        <span className="font-bold text-emerald-800">
                          {stProg.length} / {lessons.length}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-bold text-gold-600">
                        {avgScore}
                      </td>
                      <td className="py-3 px-2">
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 font-bold">
                          {activeErrors}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold">
                          {resolvedErrors}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* رادار الأخطاء الشائعة */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border-2 border-gold-400/50 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
            <Radar className="w-5 h-5 text-gold-600" />
            <span>رادار الأخطاء الشائعة في الفوج</span>
          </div>

          {errorRadar.rulesRanked.length === 0 ? (
            <p className="text-xs text-gray-500 bg-cream-50 p-3 rounded-xl">
              لا توجد أخطاء نشطة مسجلة حالياً في هذا الفوج.
            </p>
          ) : (
            <div className="space-y-2.5">
              {errorRadar.rulesRanked.map(({ category, count, rule }) => {
                const widthPct = Math.round((count / errorRadar.maxCount) * 100);
                return (
                  <div key={category} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-emerald-950">{category}</span>
                      <span className="text-gray-600">{count} مواضع</span>
                    </div>
                    <div className="w-full h-2.5 bg-cream-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: rule.color
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {errorRadar.topSurahs.length > 0 && (
            <div className="pt-3 border-t border-cream-200 space-y-2">
              <div className="text-xs font-extrabold text-gray-600">
                أكثر السور احتياجاً للمراجعة:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {errorRadar.topSurahs.map(({ surah, count }) => (
                  <span
                    key={surah.number}
                    className="px-2.5 py-1 rounded-lg bg-cream-100 border border-cream-300 text-[11px] font-bold text-emerald-950"
                  >
                    {surah.name} ({count})
                  </span>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
