import { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  History,
  ImagePlus,
  Maximize2,
  PenTool,
  Save,
  X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useClassroomRoster } from '../hooks/useClassroomRoster';
import { useWhiteboards } from '../hooks/useWhiteboards';
import {
  fitExcalidrawContent,
  insertImageFileToExcalidraw,
  parseWhiteboardScene,
  serializeWhiteboardScene
} from '../utils/whiteboardSerializer';
import WhiteboardCanvas from './WhiteboardCanvas';
import WhiteboardHistorySidebar from './WhiteboardHistorySidebar';

export default function WhiteboardModal({
  isOpen,
  onOpenChange,
  isMushafOpen = false,
  hideFloatingButton = false
}) {
  const { isStaff } = useAuth();
  const { halqat } = useClassroomRoster(isOpen && isStaff);
  const {
    whiteboards,
    loading,
    saving,
    errorMsg,
    loadWhiteboards,
    saveWhiteboard,
    deleteWhiteboard
  } = useWhiteboards({ enabled: isOpen && isStaff });

  const fileInputRef = useRef(null);
  const [excalidrawAPI, setExcalidrawAPI] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  const [currentBoardId, setCurrentBoardId] = useState(null);
  const [boardTitle, setBoardTitle] = useState('');
  const [selectedHalqaId, setSelectedHalqaId] = useState('all');
  const [isPublished, setIsPublished] = useState(false);

  const [sessionKey, setSessionKey] = useState('new_initial');
  const [initialData, setInitialData] = useState(() =>
    parseWhiteboardScene(null)
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (!statusMessage) return;
    const t = setTimeout(() => setStatusMessage(''), 4000);
    return () => clearTimeout(t);
  }, [statusMessage]);

  if (!isStaff) return null;

  function handleSelectBoard(board) {
    setCurrentBoardId(board.id);
    setBoardTitle(board.title || '');
    setSelectedHalqaId(board.halqa_id || 'all');
    setIsPublished(Boolean(board.is_published));
    setInitialData(parseWhiteboardScene(board.board_data, { viewMode: false }));
    setSessionKey(`board_${board.id}_${board.updated_at || ''}`);
    setHasUnsavedChanges(false);
    setStatusMessage('');
  }

  function handleNewBoard() {
    setCurrentBoardId(null);
    setBoardTitle('');
    setIsPublished(false);
    setInitialData(parseWhiteboardScene(null, { viewMode: false }));
    setSessionKey(`new_${Date.now()}`);
    setHasUnsavedChanges(false);
    setStatusMessage('تم فتح سبورة جديدة جاهزة للرسم.');
  }

  async function persistBoard(nextPublishedState = isPublished) {
    if (!excalidrawAPI) return;
    const serialized = serializeWhiteboardScene(excalidrawAPI);
    const titleToSave =
      (boardTitle || '').trim() ||
      `شرح ${new Date().toLocaleDateString('ar-MA', { day: 'numeric', month: 'short' })}`;

    const res = await saveWhiteboard({
      id: currentBoardId,
      title: titleToSave,
      halqaId: selectedHalqaId,
      boardData: serialized,
      isPublished: nextPublishedState
    });

    if (res?.data) {
      setCurrentBoardId(res.data.id);
      setBoardTitle(res.data.title);
      setIsPublished(Boolean(res.data.is_published));
      setHasUnsavedChanges(false);
      setStatusMessage(
        res.data.is_published
          ? 'تم حفظ السبورة ونشرها لطلاب الفوج المحدد بنجاح!'
          : 'تم حفظ السبورة في السجل كمسودة بنجاح.'
      );
    }
  }

  async function handleTogglePublish() {
    const nextVal = !isPublished;
    setIsPublished(nextVal);
    await persistBoard(nextVal);
  }

  async function handleDeleteBoard(item) {
    const confirmed = window.confirm(
      `هل تريد حذف السبورة «${item.title || 'بدون عنوان'}» نهائياً؟`
    );
    if (!confirmed) return;

    const res = await deleteWhiteboard(item.id);
    if (res?.ok) {
      if (currentBoardId === item.id) {
        handleNewBoard();
      }
      setStatusMessage('تم حذف السبورة من السجل.');
    }
  }

  async function handleInsertImageChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !excalidrawAPI) return;
    try {
      await insertImageFileToExcalidraw(excalidrawAPI, file);
      setHasUnsavedChanges(true);
      setStatusMessage('تم إدراج الصورة على اللوحة؛ يمكنك سحبها وتغيير حجمها.');
    } catch (err) {
      setStatusMessage(err?.message || 'تعذر إدراج الصورة');
    }
  }

  return (
    <>
      {!isOpen && !isMushafOpen && !hideFloatingButton && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex items-center gap-2 bg-gradient-to-l from-gold-500 via-gold-400 to-gold-500 text-emerald-950 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full shadow-2xl border-2 border-emerald-900 hover:scale-105 active:scale-95 transition-all cursor-pointer print:hidden"
          title="فتح السبورة البيضاء التفاعلية وسجل الشروحات"
        >
          <PenTool className="w-5 h-5 text-emerald-950 shrink-0" />
          <span className="text-xs sm:text-sm font-extrabold hidden sm:inline">
            السبورة البيضاء
          </span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-1.5 sm:p-3">
          <div className="bg-cream-50 rounded-3xl border-2 border-emerald-800 w-full h-full flex flex-col overflow-hidden shadow-2xl">
            {/* الشريط العلوي للسبورة */}
            <div className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white px-3 sm:px-4 py-2.5 border-b-2 border-gold-400/50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                    sidebarOpen
                      ? 'bg-gold-400 text-emerald-950 border-gold-300'
                      : 'bg-emerald-950/70 text-gold-200 border-gold-400/40 hover:bg-emerald-800'
                  }`}
                  title="إظهار / إخفاء سجل الشروحات"
                >
                  <History className="w-4 h-4" />
                  <span className="hidden md:inline">
                    السجل ({whiteboards.length})
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-gold-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-extrabold text-gold-300 hidden sm:inline">
                    السبورة البيضاء
                  </span>
                </div>

                <input
                  type="text"
                  value={boardTitle}
                  onChange={(e) => {
                    setBoardTitle(e.target.value);
                    setHasUnsavedChanges(true);
                  }}
                  placeholder="عنوان السبورة (مثال: شرح مخارج الحروف)..."
                  className="w-36 sm:w-64 min-w-0 bg-emerald-950/80 text-white placeholder-emerald-200/60 border border-gold-400/40 rounded-xl px-3 py-1.5 text-xs font-bold focus:outline-none focus:border-gold-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <select
                  value={selectedHalqaId}
                  onChange={(e) => {
                    setSelectedHalqaId(e.target.value);
                    setHasUnsavedChanges(true);
                  }}
                  className="bg-emerald-950 text-gold-200 border border-gold-400/40 rounded-xl px-2.5 py-1.5 font-bold outline-none cursor-pointer"
                  title="تحديد الفوج المستهدف عند النشر"
                >
                  <option value="all">جميع الأفواج (عام)</option>
                  {halqat.map((h) => (
                    <option key={h.id} value={h.id}>
                      الفوج: {h.name}
                    </option>
                  ))}
                </select>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleInsertImageChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 border border-emerald-600 text-cream-50 font-bold transition"
                  title="إدراج صورة توضيحية (أو Ctrl+V / سحب وإفلات)"
                >
                  <ImagePlus className="w-4 h-4 text-gold-300" />
                  <span className="hidden md:inline">إدراج صورة</span>
                </button>

                <button
                  type="button"
                  onClick={() => fitExcalidrawContent(excalidrawAPI)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-800 border border-gold-400/30 text-gold-200 font-bold transition"
                  title="توسيط واحتواء محتوى السبورة"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">احتواء</span>
                </button>

                <button
                  type="button"
                  onClick={handleTogglePublish}
                  disabled={saving}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-extrabold border transition disabled:opacity-50 ${
                    isPublished
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400'
                      : 'bg-cream-100/15 hover:bg-cream-100/25 text-gold-200 border-gold-400/40'
                  }`}
                  title="تفعيل أو إيقاف ظهور السبورة لطلاب الفوج المحدد"
                >
                  {isPublished ? (
                    <>
                      <Eye className="w-4 h-4" />
                      <span>منشور للطلاب</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4" />
                      <span>نشر للطلاب</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => persistBoard(isPublished)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 font-extrabold shadow transition disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'جارٍ الحفظ...' : 'حفظ في السجل'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="p-1.5 rounded-xl bg-rose-900/70 hover:bg-rose-800 text-white transition"
                  title="إغلاق السبورة"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* شريط التنبيهات والحالة */}
            {(errorMsg || statusMessage || hasUnsavedChanges) && (
              <div
                className={`px-4 py-1.5 text-[11px] font-bold flex flex-wrap items-center justify-between gap-2 border-b ${
                  errorMsg
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : statusMessage
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-amber-50 text-amber-900 border-amber-200'
                }`}
              >
                <span>
                  {errorMsg ||
                    statusMessage ||
                    'توجد رسومات أو تعديلات غير محفوظة في السجل بعد.'}
                </span>
                <span className="text-[10px] text-gray-500 hidden sm:inline">
                  تلميح: يمكنك لصق الصور مباشرةً بـ Ctrl+V أو سحبها وإفلاتها على اللوحة
                </span>
              </div>
            )}

            {/* مساحة العمل: السجل الجانبي + لوحة Excalidraw */}
            <div className="flex-1 flex min-h-0 overflow-hidden relative">
              {sidebarOpen && (
                <div className="w-64 sm:w-72 shrink-0 h-full absolute sm:static inset-y-0 right-0 z-20 shadow-xl sm:shadow-none">
                  <WhiteboardHistorySidebar
                    whiteboards={whiteboards}
                    halqat={halqat}
                    selectedId={currentBoardId}
                    isTeacher={true}
                    loading={loading}
                    onSelect={handleSelectBoard}
                    onCreateNew={handleNewBoard}
                    onDelete={handleDeleteBoard}
                    onRefresh={loadWhiteboards}
                  />
                </div>
              )}

              <div className="flex-1 min-w-0 min-h-0 relative">
                <WhiteboardCanvas
                  boardKey={sessionKey}
                  initialData={initialData}
                  viewModeEnabled={false}
                  onApiReady={setExcalidrawAPI}
                  onSceneChange={() => {
                    if (!hasUnsavedChanges) setHasUnsavedChanges(true);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
