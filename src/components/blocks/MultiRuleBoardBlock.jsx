import { useMemo, useState } from 'react';
import {
  getAyahWords,
  getAyahsInRange,
  getSurahByNumber,
  wordKey
} from '../../utils/warshHelper';
import { TAJWEED_RULES, getRuleByCategory } from '../../data/tajweedRules';

export default function MultiRuleBoardBlock({ block }) {
  const [activeRules, setActiveRules] = useState([]);

  const surah = useMemo(
    () => getSurahByNumber(block.surah_number),
    [block.surah_number]
  );
  const ayahs = useMemo(
    () => getAyahsInRange(block.surah_number, block.from_ayah, block.to_ayah),
    [block.surah_number, block.from_ayah, block.to_ayah]
  );

  const rulesMap = useMemo(() => {
    const map = {};
    (block.target_words || []).forEach((w) => {
      map[wordKey(w.ayah, w.word_index)] = w;
    });
    return map;
  }, [block.target_words]);

  // عرض الأزرار الخاصة بالأحكام الموجودة في المقطع فقط
  const availableRuleIds = useMemo(() => {
    const ids = new Set(
      (block.target_words || []).map((w) => getRuleByCategory(w.rule_id).id)
    );
    return ids.size > 0
      ? TAJWEED_RULES.filter((r) => ids.has(r.id))
      : TAJWEED_RULES;
  }, [block.target_words]);

  function toggleRule(ruleId) {
    setActiveRules((prev) =>
      prev.includes(ruleId) ? prev.filter((r) => r !== ruleId) : [...prev, ruleId]
    );
  }

  function showAll() {
    setActiveRules(availableRuleIds.map((r) => r.id));
  }

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div>
          <h4 className="text-base sm:text-lg font-extrabold text-emerald-950">
            {block.title || 'لوحة التلوين المتعدد للأحكام'}
          </h4>
          <p className="text-xs text-gray-600">
            {surah.name} • اختر الأحكام من الأسفل لتلوين مواضعها في الآيات
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            activeRules.length === availableRuleIds.length
              ? setActiveRules([])
              : showAll()
          }
          className="px-3 py-1 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold transition"
        >
          {activeRules.length === availableRuleIds.length
            ? 'إخفاء التلوين'
            : 'إظهار جميع الأحكام'}
        </button>
      </div>

      <div className="bg-cream-50/70 border border-cream-300 rounded-2xl p-5 mushaf-text text-2xl sm:text-3xl leading-[2.6] text-gray-900">
        {ayahs.map((ayahObj) => {
          const words = getAyahWords(ayahObj.text);
          return (
            <span key={ayahObj.ayah}>
              {words.map((word, wIdx) => {
                const target = rulesMap[wordKey(ayahObj.ayah, wIdx)];
                const rule = target ? getRuleByCategory(target.rule_id) : null;
                const isHighlighted = rule && activeRules.includes(rule.id);

                return (
                  <span key={`${ayahObj.ayah}-${wIdx}`}>
                    <span
                      style={
                        isHighlighted
                          ? {
                              backgroundColor: rule.bgLight,
                              borderBottom: `3px solid ${rule.color}`
                            }
                          : undefined
                      }
                      title={isHighlighted ? rule.label : undefined}
                      className="inline-block px-1 rounded-lg transition-all"
                    >
                      {word}
                    </span>{' '}
                  </span>
                );
              })}
              <span className="inline-flex items-center justify-center w-6 h-6 mx-1 rounded-full border border-gold-500 text-xs font-sans font-extrabold text-emerald-950 bg-white align-middle">
                {ayahObj.ayah}
              </span>{' '}
            </span>
          );
        })}
      </div>

      {/* أزرار الأحكام اللونية */}
      <div className="flex flex-wrap gap-2 pt-1">
        {availableRuleIds.map((rule) => {
          const active = activeRules.includes(rule.id);
          return (
            <button
              key={rule.id}
              type="button"
              onClick={() => toggleRule(rule.id)}
              style={
                active
                  ? { backgroundColor: rule.color, color: '#FFFFFF', borderColor: rule.color }
                  : { borderColor: rule.color }
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 transition flex items-center gap-1.5 ${
                active ? 'shadow-sm' : 'bg-white text-gray-800 hover:bg-cream-50'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: active ? '#FFFFFF' : rule.color }}
              />
              <span>{rule.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
