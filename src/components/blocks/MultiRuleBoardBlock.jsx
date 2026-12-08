import { useMemo, useState } from 'react';
import {
  getAyahRenderTokens,
  getAyahsInRange,
  getSurahByNumber,
  wordKey
} from '../../utils/warshHelper';
import { getRuleByCategory } from '../../data/tajweedRules';
import { useTajweedTags } from '../../hooks/useTajweedTags';

export default function MultiRuleBoardBlock({ block }) {
  const { allTags, customTags } = useTajweedTags();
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

  const availableRuleIds = useMemo(() => {
    const ids = new Set(
      (block.target_words || []).map(
        (w) => getRuleByCategory(w.rule_id, customTags).id
      )
    );
    return ids.size > 0
      ? allTags.filter((r) => ids.has(r.id))
      : allTags;
  }, [block.target_words, allTags, customTags]);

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
            سُورَةُ {surah.name} • اختر الأحكام من الأسفل لتلوين مواضعها في الآيات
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

      <div
        className="bg-cream-50/70 border border-cream-300 rounded-2xl p-5 font-mushaf mushaf-text text-2xl sm:text-3xl text-gray-900"
        style={{ lineHeight: 2.4, wordSpacing: '0.25em' }}
      >
        {ayahs.map((ayahObj) => {
          const tokens = getAyahRenderTokens(ayahObj.text);
          return (
            <span key={ayahObj.ayah}>
              {tokens.map(({ wordIndex, word, trailingAyahNumber }) => {
                const target = word
                  ? rulesMap[wordKey(ayahObj.ayah, wordIndex)]
                  : null;
                const rule = target
                  ? getRuleByCategory(target.rule_id, customTags)
                  : null;
                const isHighlighted = rule && activeRules.includes(rule.id);

                const wordNode = !word ? null : (
                  <span
                    style={
                      isHighlighted
                        ? {
                            backgroundColor: rule.bgLight,
                            borderBottom: `3px solid ${rule.color}`
                          }
                        : undefined
                    }
                    className="mushaf-word mx-1 transition-all"
                  >
                    {word}
                  </span>
                );

                if (trailingAyahNumber) {
                  return (
                    <span key={`${ayahObj.ayah}-${wordIndex}`}>
                      <span className="inline-block whitespace-nowrap">
                        {wordNode}
                        <span className="inline-block ms-1 px-1 text-emerald-900 select-none">
                          {trailingAyahNumber}
                        </span>
                      </span>{' '}
                    </span>
                  );
                }

                return (
                  <span key={`${ayahObj.ayah}-${wordIndex}`}>
                    {wordNode}{' '}
                  </span>
                );
              })}
            </span>
          );
        })}
      </div>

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
                  ? {
                      backgroundColor: rule.color,
                      color: '#FFFFFF',
                      borderColor: rule.color
                    }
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
