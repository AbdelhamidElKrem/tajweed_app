import {
  convertToExcalidrawElements,
  serializeAsJSON
} from '@excalidraw/excalidraw';

/**
 * تحويل مشهد Excalidraw الكامل (العناصر، حالة اللوحة، والصور المرفقة) إلى كائن JSON آمن للتخزين في PostgreSQL JSONB
 */
export function serializeWhiteboardScene(excalidrawAPI) {
  if (!excalidrawAPI) {
    return {
      elements: [],
      appState: { viewBackgroundColor: '#FFFFFF' },
      files: {}
    };
  }

  const elements = excalidrawAPI.getSceneElements();
  const appState = excalidrawAPI.getAppState();
  const files = excalidrawAPI.getFiles() || {};

  const jsonStr = serializeAsJSON(elements, appState, files, 'database');
  const parsed = JSON.parse(jsonStr);

  return {
    type: parsed.type || 'excalidraw',
    version: parsed.version || 2,
    elements: parsed.elements || [],
    appState: {
      ...(parsed.appState || {}),
      viewBackgroundColor: appState?.viewBackgroundColor || '#FFFFFF',
      scrollX: appState?.scrollX ?? 0,
      scrollY: appState?.scrollY ?? 0,
      zoom: appState?.zoom || { value: 1 }
    },
    files: parsed.files || {}
  };
}

/**
 * استرجاع بيانات السبورة المحفوظة إلى صيغة initialData الصالحة لمكون Excalidraw
 */
export function parseWhiteboardScene(boardData, { viewMode = false } = {}) {
  const safeData = boardData && typeof boardData === 'object' ? boardData : {};
  const elements = Array.isArray(safeData.elements) ? safeData.elements : [];
  const rawAppState =
    safeData.appState && typeof safeData.appState === 'object'
      ? safeData.appState
      : {};
  const files =
    safeData.files && typeof safeData.files === 'object' ? safeData.files : {};

  return {
    elements,
    appState: {
      viewBackgroundColor: rawAppState.viewBackgroundColor || '#FFFFFF',
      currentItemStrokeColor: '#065F46',
      scrollX: rawAppState.scrollX ?? 0,
      scrollY: rawAppState.scrollY ?? 0,
      zoom: rawAppState.zoom || { value: 1 },
      viewModeEnabled: Boolean(viewMode)
    },
    files,
    scrollToContent: viewMode && elements.length > 0
  };
}

/**
 * إدراج ملف صورة (مثل رسم توضيحي لمخارج الحروف واللسان) في منتصف مجال الرؤية الحالي على السبورة
 */
export function insertImageFileToExcalidraw(excalidrawAPI, file) {
  return new Promise((resolve, reject) => {
    if (!excalidrawAPI || !file) {
      reject(new Error('السبورة غير جاهزة لإدراج الصورة'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = () => {
      const dataURL = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير صالحة'));
      img.onload = () => {
        const maxDim = 440;
        const naturalW = img.naturalWidth || 320;
        const naturalH = img.naturalHeight || 240;
        const scaleRatio = Math.min(1, maxDim / Math.max(naturalW, naturalH));
        const width = Math.round(naturalW * scaleRatio);
        const height = Math.round(naturalH * scaleRatio);

        const fileId = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        excalidrawAPI.addFiles([
          {
            id: fileId,
            dataURL,
            mimeType: file.type || 'image/png',
            created: Date.now(),
            lastRetrieved: Date.now()
          }
        ]);

        const appState = excalidrawAPI.getAppState();
        const zoom = appState?.zoom?.value || 1;
        const centerX =
          -(appState?.scrollX ?? 0) + (appState?.width || 800) / (2 * zoom);
        const centerY =
          -(appState?.scrollY ?? 0) + (appState?.height || 600) / (2 * zoom);

        const created = convertToExcalidrawElements([
          {
            type: 'image',
            fileId,
            x: centerX - width / 2,
            y: centerY - height / 2,
            width,
            height,
            status: 'saved',
            scale: [1, 1]
          }
        ]);

        const existing = excalidrawAPI.getSceneElementsIncludingDeleted();
        const target = created[0];

        excalidrawAPI.updateScene({
          elements: [...existing, ...created],
          appState: target
            ? { selectedElementIds: { [target.id]: true } }
            : undefined
        });
        excalidrawAPI.setActiveTool({ type: 'selection' });

        resolve(target);
      };
      img.src = dataURL;
    };
    reader.readAsDataURL(file);
  });
}

export function formatArabicBoardDate(isoStr) {
  if (!isoStr) return 'الآن';
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ar-MA', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function adjustExcalidrawZoom(excalidrawAPI, delta) {
  if (!excalidrawAPI) return;
  const appState = excalidrawAPI.getAppState();
  const currentZoom = appState?.zoom?.value || 1;
  const nextZoom = Math.max(0.2, Math.min(4, Number((currentZoom + delta).toFixed(2))));
  excalidrawAPI.updateScene({
    appState: {
      zoom: { value: nextZoom }
    }
  });
}

export function fitExcalidrawContent(excalidrawAPI) {
  if (!excalidrawAPI) return;
  const elements = excalidrawAPI.getSceneElements();
  if (elements.length > 0) {
    excalidrawAPI.scrollToContent(elements, {
      fitToViewport: true,
      viewportZoomFactor: 0.9,
      animate: true
    });
  } else {
    excalidrawAPI.updateScene({
      appState: { zoom: { value: 1 }, scrollX: 0, scrollY: 0 }
    });
  }
}
