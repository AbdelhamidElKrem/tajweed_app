import { useEffect, useRef, useState } from 'react';
import {
  FolderOpen,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Volume2
} from 'lucide-react';
import {
  WARSH_AYAH_RECITERS,
  WARSH_SURAH_RECITERS,
  getAyahAudioUrl,
  getSurahAudioUrl
} from '../config/assets';

function formatTime(sec) {
  if (!sec || Number.isNaN(sec)) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function SurahAudioPlayer({
  surahNumber,
  surahName,
  activeAyah = null,
  onAyahEnded,
  onClearActiveAyah
}) {
  const audioRef = useRef(null);
  const localObjectUrlRef = useRef(null);

  const [audioMode, setAudioMode] = useState('surah'); // 'surah' | 'ayah'
  const [surahReciterId, setSurahReciterId] = useState(WARSH_SURAH_RECITERS[0].id);
  const [reciterId, setReciterId] = useState(WARSH_AYAH_RECITERS[0].id);
  const [selectedAyahNum, setSelectedAyahNum] = useState(1);
  const [playPageMode, setPlayPageMode] = useState(false);

  const [audioSrc, setAudioSrc] = useState(() =>
    getSurahAudioUrl(surahNumber, surahReciterId)
  );
  const [isAvailable, setIsAvailable] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [loop, setLoop] = useState(false);
  const [isLocalFile, setIsLocalFile] = useState(false);

  useEffect(() => {
    if (!activeAyah) return;
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    setAudioMode('ayah');
    setSelectedAyahNum(activeAyah.ayahNumber);
    setIsLocalFile(false);
    setIsAvailable(true);
    setCurrentTime(0);
    setDuration(0);

    const url = getAyahAudioUrl(
      reciterId,
      activeAyah.surahNumber,
      activeAyah.ayahNumber
    );
    setAudioSrc(url);

    setTimeout(() => {
      audioRef.current?.play()?.catch(() => {});
    }, 60);
  }, [activeAyah, reciterId]);

  useEffect(() => {
    if (audioMode !== 'surah') return;
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setIsLocalFile(false);
    setIsAvailable(true);
    setAudioSrc(getSurahAudioUrl(surahNumber, surahReciterId));
  }, [surahNumber, surahReciterId, audioMode]);

  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed, audioSrc]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.load();
    }
  }, [audioSrc]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = loop;
    }
  }, [loop]);

  function switchMode(nextMode) {
    setAudioMode(nextMode);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setIsAvailable(true);
    if (nextMode === 'surah') {
      if (onClearActiveAyah) onClearActiveAyah();
      setAudioSrc(getSurahAudioUrl(surahNumber, surahReciterId));
    } else {
      const aNum = activeAyah?.ayahNumber || selectedAyahNum || 1;
      setAudioSrc(getAyahAudioUrl(reciterId, surahNumber, aNum));
    }
  }

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio || !isAvailable) return;
    if (audio.paused) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }

  function handleSeek(e) {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const pct = Number(e.target.value);
    audio.currentTime = (pct / 100) * duration;
  }

  function handleLocalFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    localObjectUrlRef.current = url;
    setAudioSrc(url);
    setIsLocalFile(true);
    setIsAvailable(true);
    setIsPlaying(false);
    setCurrentTime(0);
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="bg-emerald-950 text-white rounded-2xl border border-gold-400/40 px-4 py-3 shadow-sm space-y-2.5">
      <audio
        key={audioSrc}
        ref={audioRef}
        src={audioSrc}
        preload="metadata"
        onCanPlay={() => setIsAvailable(true)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          if (audioMode === 'ayah' && !loop && playPageMode && onAyahEnded) {
            onAyahEnded();
          }
        }}
        onError={() => {
          setIsAvailable(false);
          setIsPlaying(false);
        }}
      />

      {/* صف التبديل واختيار القارئ */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] border-b border-emerald-800/80 pb-2">
        <div className="flex items-center gap-1 bg-emerald-900/90 p-0.5 rounded-xl border border-gold-400/30">
          <button
            type="button"
            onClick={() => switchMode('surah')}
            className={`px-2.5 py-1 rounded-lg font-bold transition ${
              audioMode === 'surah'
                ? 'bg-gold-400 text-emerald-950'
                : 'text-emerald-100 hover:bg-emerald-800'
            }`}
          >
            قارئ السور الكاملة
          </button>
          <button
            type="button"
            onClick={() => switchMode('ayah')}
            className={`px-2.5 py-1 rounded-lg font-bold transition ${
              audioMode === 'ayah'
                ? 'bg-gold-400 text-emerald-950'
                : 'text-emerald-100 hover:bg-emerald-800'
            }`}
          >
            قارئ الآيات المفصلة (بالنقر)
          </button>
        </div>

        {audioMode === 'surah' ? (
          <select
            value={surahReciterId}
            onChange={(e) => setSurahReciterId(e.target.value)}
            className="bg-emerald-900 border border-gold-400/40 rounded-lg px-2 py-1 text-gold-200 font-bold outline-none"
          >
            {WARSH_SURAH_RECITERS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={reciterId}
              onChange={(e) => setReciterId(e.target.value)}
              className="bg-emerald-900 border border-gold-400/40 rounded-lg px-2 py-1 text-gold-200 font-bold outline-none"
            >
              {WARSH_AYAH_RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>

            {onAyahEnded && (
              <button
                type="button"
                onClick={() => setPlayPageMode((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-bold transition ${
                  playPageMode
                    ? 'bg-gold-400 text-emerald-950 border-gold-400'
                    : 'bg-emerald-900 text-emerald-100 border-emerald-800 hover:bg-emerald-800'
                }`}
              >
                <ListMusic className="w-3.5 h-3.5" />
                <span>تلاوة الصفحة متصلة</span>
              </button>
            )}
          </div>
        )}
      </div>

      {isAvailable ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-gold-400 hover:bg-gold-500 text-emerald-950 flex items-center justify-center shadow transition shrink-0"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </button>
            <div className="text-xs">
              <div className="font-bold text-gold-400 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5" />
                <span>
                  {surahName}
                  {audioMode === 'ayah' ? ` — آية ${selectedAyahNum}` : ''}
                </span>
              </div>
              <div className="text-[11px] text-emerald-100/80">
                {isLocalFile
                  ? 'ملف صوتي محلي'
                  : audioMode === 'ayah'
                    ? 'تلاوة مفصلة برواية ورش — انقر على رقم أي آية للتشغيل'
                    : 'تلاوة السورة كاملة برواية ورش'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[180px] max-w-md">
            <span className="text-[11px] font-mono text-emerald-200 w-10 text-left">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={progress}
              onChange={handleSeek}
              className="w-full accent-gold-400 h-1.5 bg-emerald-900 rounded-lg cursor-pointer"
            />
            <span className="text-[11px] font-mono text-emerald-200 w-10 text-right">
              {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {[0.75, 1.0, 1.25].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setSpeed(rate)}
                className={`px-2 py-1 rounded-lg font-bold transition ${
                  speed === rate
                    ? 'bg-gold-400 text-emerald-950'
                    : 'bg-emerald-900 text-emerald-100 hover:bg-emerald-800'
                }`}
              >
                {rate}x
              </button>
            ))}

            <button
              type="button"
              onClick={() => setLoop((prev) => !prev)}
              className={`p-1.5 rounded-lg border transition ${
                loop
                  ? 'bg-gold-400 text-emerald-950 border-gold-400'
                  : 'bg-emerald-900 text-emerald-100 border-emerald-800 hover:bg-emerald-800'
              }`}
            >
              <Repeat className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-cream-200">
            <Volume2 className="w-4 h-4 text-gold-400 shrink-0" />
            <span>
              التلاوة الصوتية غير متوفرة حالياً من الخادم المختار — يمكنك التبديل لقارئ آخر أو اختيار ملف من الجهاز
            </span>
          </div>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 border border-gold-400/50 text-gold-300 font-bold cursor-pointer transition">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>اختيار ملف صوتي</span>
            <input
              type="file"
              accept="audio/*"
              onChange={handleLocalFile}
              className="hidden"
            />
          </label>
        </div>
      )}
    </div>
  );
}
