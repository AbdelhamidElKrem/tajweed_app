import { History, Plus, RefreshCw, Trash2, Users } from 'lucide-react';
import { formatArabicBoardDate } from '../utils/whiteboardSerializer';

export default function WhiteboardHistorySidebar({
  whiteboards = [],
  halqat = [],
  selectedId = null,
  isTeacher = false,
  loading = false,
  onSelect,
  onCreateNew,
  onDelete,
  onRefresh,
  emptyText = 'لا توجد سبورات محفوظة بعد.'
}) {
  function getHalqaName(halqaId) {
    if (!halqaId) return 'جميع الأفواج';
    return halqat.find((h) => h.id === halqaId)?.name || 'فوج محدد';
  }

  return (
    <aside className="flex flex-col h-full bg-cream-50/90 border-l border-cream-300 overflow-hidden">
      <div className="p-3.5 border-b border-cream-300 bg-white space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-emerald-950 font-extrabold text-xs">
            <History className="w-4 h-4 text-emerald-800 shrink-0" />
            <span>
              {isTeacher ? 'سجل الشروحات المحفوظة' : 'سجل سبورات الأستاذ'}
            </span>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="p-1.5 rounded-lg bg-cream-100 hover:bg-cream-200 text-emerald-900 transition disabled:opacity-50"
              title="تحديث السجل"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>

        {isTeacher && onCreateNew && (
          <button
            type="button"
            onClick={onCreateNew}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>سبورة جديدة</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {loading && whiteboards.length === 0 ? (
          <div className="p-4 text-center text-xs text-gray-500">
            جارٍ تحميل السجل...
          </div>
        ) : whiteboards.length === 0 ? (
          <div className="p-4 text-center text-xs text-gray-500 bg-white rounded-xl border border-cream-200">
            {emptyText}
          </div>
        ) : (
          whiteboards.map((item) => {
            const active = selectedId === item.id;
            return (
              <div
                key={item.id}
                onClick={() => onSelect && onSelect(item)}
                className={`group rounded-xl border p-2.5 cursor-pointer transition space-y-1.5 ${
                  active
                    ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                    : 'bg-white border-cream-300 hover:border-emerald-700/50 hover:bg-cream-100/70 text-emerald-950'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-extrabold line-clamp-2 leading-snug">
                    {item.title || 'سبورة بدون عنوان'}
                  </h4>

                  {isTeacher && onDelete && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(item);
                      }}
                      className={`p-1 rounded-lg shrink-0 transition ${
                        active
                          ? 'text-rose-200 hover:text-white hover:bg-rose-900/40'
                          : 'text-gray-400 hover:text-rose-600 hover:bg-rose-50 opacity-75 group-hover:opacity-100'
                      }`}
                      title="حذف السبورة"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                  <span
                    className={active ? 'text-emerald-100' : 'text-gray-500'}
                  >
                    {formatArabicBoardDate(item.updated_at || item.created_at)}
                  </span>

                  <div className="flex items-center gap-1">
                    {isTeacher && (
                      <span
                        className={`px-1.5 py-0.5 rounded font-bold ${
                          item.is_published
                            ? active
                              ? 'bg-gold-400 text-emerald-950'
                              : 'bg-emerald-100 text-emerald-900'
                            : active
                              ? 'bg-emerald-950/60 text-emerald-100'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {item.is_published ? 'منشورة' : 'مسودة'}
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-bold ${
                        active
                          ? 'bg-emerald-950/50 text-gold-200'
                          : 'bg-cream-100 text-emerald-900'
                      }`}
                    >
                      <Users className="w-2.5 h-2.5" />
                      <span>{getHalqaName(item.halqa_id)}</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
