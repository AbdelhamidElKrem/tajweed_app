import { useEffect, useState } from 'react';
import {
  Eye,
  History,
  Maximize2,
  PenTool,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { useWhiteboards } from '../hooks/useWhiteboards';
import {
  adjustExcalidrawZoom,
  fitExcalidrawContent,
  formatArabicBoardDate,
  parseWhiteboardScene
} from '../utils/whiteboardSerializer';
import WhiteboardCanvas from './WhiteboardCanvas';
import WhiteboardHistorySidebar from './WhiteboardHistorySidebar';

export default function StudentWhiteboardsView() {
  const { whiteboards, loading, errorMsg, loadWhiteboards } = useWhiteboards({
    enabled: true
  });

  const [excalidrawAPI, setExcalidrawAPI] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [selectedBoardId, setSelectedBoardId] = useState(null);

  useEffect(() => {
    if (whiteboards.length === 0) {
      setSelectedBoardId(null);
      return;
    }
    const exists = whiteboards.some((w) => w.id === selectedBoardId);
    if (!exists) {
      setSelectedBoardId(whiteboards[0].id);
    }
  }, [whiteboards, selectedBoardId]);

  const activeBoard =
    whiteboards.find((w) => w.id === selectedBoardId) || null;

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/30 shadow-sm overflow-hidden flex flex-col h-[78vh] min-h-[540px]">
      {/* الشريط العلوي للطالب */}
      <div className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white px-4 py-3 border-b-2 border-gold-400/40 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${
              sidebarOpen
                ? 'bg-gold-400 text-emerald-950 border-gold-300'
                : 'bg-emerald-950/70 text-gold-200 border-gold-400/40'
            }`}
          >
            <History className="w-4 h-4" />
            <span>السجل ({whiteboards.length})</span>
          </button>

          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-gold-300 flex items-center gap-1.5">
              <PenTool className="w-4 h-4 text-gold-400" />
              <span>{activeBoard?.title || 'سبورات الشرح التوضيحية'}</span>
            </h3>
            <p className="text-[11px] text-emerald-100/80">
              {activeBoard
                ? `آخر تحديث: ${formatArabicBoardDate(activeBoard.updated_at || activeBoard.created_at)} • وضع القراءة والتصفح`
                : 'اختر سبورة من القائمة الجانبية لاستعراض شرح الأستاذ'}
            </p>
          </div>
        </div>

        {activeBoard && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-950/80 border border-gold-400/30 text-gold-200 font-bold">
              <Eye className="w-3.5 h-3.5" />
              <span>وضع القراءة فقط</span>
            </span>

            <button
              type="button"
              onClick={() => adjustExcalidrawZoom(excalidrawAPI, 0.2)}
              className="p-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 border border-emerald-600 text-white transition"
              title="تكبير"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => adjustExcalidrawZoom(excalidrawAPI, -0.2)}
              className="p-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 border border-emerald-600 text-white transition"
              title="تصغير"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => fitExcalidrawContent(excalidrawAPI)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 font-extrabold transition"
              title="احتواء كامل الشرح في الشاشة"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>احتواء الشرح</span>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border-b border-rose-200 text-rose-800 px-4 py-2 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* جسم الصفحة: سجل السبورات + عارض القراءة فقط */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {sidebarOpen && (
          <div className="w-60 sm:w-72 shrink-0 h-full absolute sm:static inset-y-0 right-0 z-20 shadow-xl sm:shadow-none">
            <WhiteboardHistorySidebar
              whiteboards={whiteboards}
              selectedId={activeBoard?.id || null}
              isTeacher={false}
              loading={loading}
              onSelect={(item) => setSelectedBoardId(item.id)}
              onRefresh={loadWhiteboards}
              emptyText="لم ينشر الأستاذ أي سبورة شرح لفوجك بعد."
            />
          </div>
        )}

        <div className="flex-1 min-w-0 min-h-0 relative bg-cream-50/40">
          {activeBoard ? (
            <WhiteboardCanvas
              boardKey={`student_${activeBoard.id}_${activeBoard.updated_at || ''}`}
              initialData={parseWhiteboardScene(activeBoard.board_data, {
                viewMode: true
              })}
              viewModeEnabled={true}
              onApiReady={(api) => {
                setExcalidrawAPI(api);
                setTimeout(() => fitExcalidrawContent(api), 60);
              }}
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-2 text-gray-500">
              <PenTool className="w-10 h-10 text-gold-500/70" />
              <p className="text-sm font-bold text-emerald-950">
                {loading
                  ? 'جارٍ تحميل سبورات الشرح...'
                  : 'لا توجد سبورات شرح منشورة حالياً'}
              </p>
              <p className="text-xs max-w-md">
                عندما ينشر الأستاذ سبورة شرح جديدة لفوجك (مثل رسوم مخارج الحروف أو تقسيم المدود)، ستظهر هنا فوراً لتكبيرها ومراجعتها.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
