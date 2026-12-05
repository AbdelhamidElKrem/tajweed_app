import { useEffect, useRef, useState } from 'react';
import { FileText, FolderOpen, X } from 'lucide-react';
import { MUSHAF_PDF_URL } from '../config/assets';

export default function MushafPdfModal({ isOpen, onClose }) {
  const localUrlRef = useRef(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [status, setStatus] = useState('checking'); // 'checking' | 'ready' | 'missing'

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setStatus('checking');

    fetch(MUSHAF_PDF_URL, { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.toLowerCase().includes('pdf')) {
          setPdfUrl(MUSHAF_PDF_URL);
          setStatus('ready');
        } else {
          setPdfUrl(null);
          setStatus('missing');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setPdfUrl(null);
        setStatus('missing');
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (localUrlRef.current) {
        URL.revokeObjectURL(localUrlRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  function handleLocalPdf(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localUrlRef.current) {
      URL.revokeObjectURL(localUrlRef.current);
    }
    const objectUrl = URL.createObjectURL(file);
    localUrlRef.current = objectUrl;
    setPdfUrl(objectUrl);
    setStatus('ready');
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-cream-50 rounded-3xl border-2 border-emerald-800 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="bg-emerald-950 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-gold-400/40">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-gold-400" />
            <h3 className="text-sm sm:text-base font-bold text-gold-400">
              مصحف المدينة برواية ورش عن نافع (PDF المرجعي)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 border border-gold-400/50 text-xs font-bold text-gold-300 cursor-pointer transition">
              <FolderOpen className="w-3.5 h-3.5" />
              <span>فتح PDF من الجهاز</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleLocalPdf}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-rose-900/60 hover:bg-rose-800 text-white transition"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-stone-200 flex items-center justify-center p-2">
          {status === 'checking' && (
            <div className="text-sm font-bold text-emerald-900">
              جارٍ التحقق من توفر ملف المصحف...
            </div>
          )}

          {status === 'ready' && pdfUrl && (
            <iframe
              src={pdfUrl}
              title="مصحف المدينة برواية ورش"
              className="w-full h-full rounded-xl bg-white border border-cream-300"
            />
          )}

          {status === 'missing' && (
            <div className="bg-white rounded-2xl border-2 border-gold-400/50 p-6 max-w-md text-center space-y-4 shadow">
              <FileText className="w-10 h-10 text-emerald-800 mx-auto" />
              <div className="space-y-1">
                <h4 className="font-bold text-emerald-950 text-base">
                  ملف مصحف المدينة PDF غير متوفر في المسار الافتراضي
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  يمكنك اختيار ملف PDF لمصحف المدينة من حاسوبك لعرضه فوراً، أو ضبط متغير{' '}
                  <code className="bg-cream-100 px-1 rounded">VITE_MUSHAF_PDF_URL</code>.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold cursor-pointer transition shadow">
                <FolderOpen className="w-4 h-4" />
                <span>اختيار ملف PDF من الحاسوب</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleLocalPdf}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
