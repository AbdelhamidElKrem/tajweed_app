import { useState } from 'react';
import { Plus, Tag, Trash2, X } from 'lucide-react';

const PRESET_COLORS = [
  '#065F46',
  '#D97706',
  '#E11D48',
  '#2563EB',
  '#7C3AED',
  '#0D9488',
  '#DC2626',
  '#9333EA'
];

export default function TagManagerBar({
  tags = [],
  lessons = [],
  selectedRuleId,
  onSelectRule,
  activeLessonFilter = '',
  onChangeLessonFilter,
  onAddTag,
  onDeleteTag,
  fixedLessonId = null
}) {
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState('');
  const [categoryGroup, setCategoryGroup] = useState('النون الساكنة');
  const [lessonId, setLessonId] = useState(fixedLessonId || '');
  const [color, setColor] = useState('#065F46');
  const [adding, setAdding] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!label.trim() || !onAddTag) return;
    setAdding(true);
    const created = await onAddTag({
      label: label.trim(),
      shortLabel: label.trim().split(' ').slice(0, 2).join(' '),
      categoryGroup,
      color,
      lessonId: fixedLessonId || lessonId || null
    });
    setAdding(false);
    if (created && onSelectRule) {
      onSelectRule(created.id);
    }
    setLabel('');
    setShowForm(false);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {!fixedLessonId && onChangeLessonFilter && lessons.length > 0 && (
            <select
              value={activeLessonFilter}
              onChange={(e) => onChangeLessonFilter(e.target.value)}
              className="bg-cream-50 border border-cream-300 rounded-xl px-2.5 py-1 text-[11px] font-bold text-emerald-950"
            >
              <option value="">كل قواعد التجويد</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  وسوم درس: {l.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[11px] font-extrabold transition"
          >
            {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showForm ? 'إغلاق' : 'إضافة وسم قاعدة'}</span>
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-cream-50 border border-gold-400/60 rounded-2xl p-3 space-y-2.5 text-xs"
        >
          <div className="flex items-center gap-1.5 font-extrabold text-emerald-950">
            <Tag className="w-3.5 h-3.5 text-gold-600" />
            <span>إضافة قاعدة / تفريع تجويدي مخصص</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="مثال: الإظهار الحلقي — حروف الحلق"
              className="sm:col-span-5 px-2.5 py-1.5 rounded-xl border border-cream-300 bg-white font-bold"
            />
            <input
              type="text"
              value={categoryGroup}
              onChange={(e) => setCategoryGroup(e.target.value)}
              placeholder="التصنيف (مثل: النون الساكنة)"
              className="sm:col-span-3 px-2.5 py-1.5 rounded-xl border border-cream-300 bg-white"
            />
            {!fixedLessonId && (
              <select
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
                className="sm:col-span-4 px-2 py-1.5 rounded-xl border border-cream-300 bg-white"
              >
                <option value="">وسم عام (لجميع الدروس)</option>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    ربط بدرس: {l.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-gray-600">اللون:</span>
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-5 h-5 rounded-full border-2 ${
                    color === c ? 'border-emerald-950 scale-110' : 'border-white'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={adding || !label.trim()}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white font-bold"
            >
              {adding ? 'جارٍ الحفظ...' : 'حفظ الوسم'}
            </button>
          </div>
        </form>
      )}

      {/* قائمة أزرار القواعد */}
      <div className="flex flex-wrap gap-1.5">
        {tags.map((rule) => {
          const isSelected = selectedRuleId === rule.id;
          return (
            <div key={rule.id} className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onSelectRule && onSelectRule(rule.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                  isSelected
                    ? 'ring-2 ring-emerald-900 bg-cream-100 text-emerald-950 border-emerald-900'
                    : 'bg-white text-gray-700 border-cream-300 hover:bg-cream-50'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: rule.color }}
                />
                <span>{rule.label}</span>
              </button>

              {!rule.isDefault && onDeleteTag && (
                <button
                  type="button"
                  onClick={() => onDeleteTag(rule.id)}
                  className="p-1 text-rose-400 hover:text-rose-700 transition"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
