import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';

export default function WhiteboardCanvas({
  boardKey,
  initialData,
  viewModeEnabled = false,
  onApiReady,
  onSceneChange
}) {
  return (
    <div className="w-full h-full relative bg-white" style={{ minHeight: '420px' }}>
      <Excalidraw
        key={boardKey}
        excalidrawAPI={onApiReady}
        initialData={initialData}
        viewModeEnabled={viewModeEnabled}
        langCode="ar-SA"
        theme="light"
        onChange={onSceneChange}
        UIOptions={{
          canvasActions: {
            changeViewBackgroundColor: !viewModeEnabled,
            clearCanvas: !viewModeEnabled,
            export: viewModeEnabled ? false : { saveFileToDisk: true },
            loadScene: !viewModeEnabled,
            saveToActiveFile: false,
            saveAsImage: true,
            toggleTheme: false
          },
          tools: {
            image: !viewModeEnabled
          }
        }}
      />
    </div>
  );
}
