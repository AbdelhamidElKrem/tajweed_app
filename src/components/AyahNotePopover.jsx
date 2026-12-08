import { useState } from 'react';
import { MessageSquareText, Trash2, X } from 'lucide-react';

export default function AyahNotePopover({
  surahName,
  ayahNumber,
  existingNote,
  isStaff,
  onSave,
  onDelete,
  onClose
}) {
  const [noteText, setNoteText] = useState(existingNote?.note_text || '');
  const [isPublic, setIsPublic] = useState(
    existingNote ? Boolean(existingNote.is_public_to_students) : true
  );
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!noteText.trim() || !onSave) return;
    setSaving(true);
    await onSave(noteText.trim(), isPublic);
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border-2 border-emerald-800 shadow-2xl w-full max-w-md p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-cream-200 pb-2.5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-950">
            <MessageSquareText className="w-4 h-4 text-gold-600" />
            <span>
              فائدة / تنبيه تجويدي — {surahName} (آية {ayahNumber})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-500 hover:bg-cream-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isStaff ? (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <textarea
              rows={4}
              required
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="مثال: هنا نقطة همزة الوصل في الوسط فيُبتدأ بها مضمومة، أما وصلاً فتُقرأ بالجرة..."
              className="w-full px-3 py-2 rounded-xl border border-cream-300 bg-cream-50/50 text-sm text-gray-800 focus:outline-none focus:border-emerald-800"
            />

            <label className="flex items-center gap-2 font-bold text-emerald-950 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="accent-emerald-800 w-4 h-4"
              />
              <span>إظهار هذا التعليق للطلاب (مرئي في حساباتهم)</span>
            </label>

            <div className="flex items-center justify-between pt-2 border-t border-cream-200">
              {existingNote ? (
                <button
                  type="button"
                  onClick={() => onDelete && onDelete(existingNote.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold border border-rose-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف التعليق</span>
                </button>
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={saving || !noteText.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-40 text-white font-bold shadow"
              >
                {saving ? 'جارٍ الحفظ...' : 'حفظ التعليق'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="bg-cream-50 border border-gold-400/50 rounded-xl p-3.5 text-sm text-gray-800 leading-relaxed">
              {existingNote?.note_text || 'لا توجد ملاحظة مضافة.'}
            </div>
            <div className="text-left">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-emerald-800 text-white text-xs font-bold"
              >
                إغلاق
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
