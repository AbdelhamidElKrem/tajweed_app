import { useEffect, useRef, useState } from 'react';
import { FolderOpen, Pause, Play, Repeat, Volume2 } from 'lucide-react';
import { getSurahAudioUrl } from '../config/assets';

function formatTime(sec) {
  if (!sec || Number.isNaN(sec)) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function SurahAudioPlayer({ surahNumber, surahName }) {
  const audioRef = useRef(null);
  const localObjectUrlRef = useRef(null);

  const [audioSrc, setAudioSrc] = useState(() => getSurahAudioUrl(surahNumber));
  const [isAvailable, setIsAvailable] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [loop, setLoop] = useState(false);
  const [isLocalFile, setIsLocalFile] = useState(false);

  // تحديث مصدر الصوت عند تغيير السورة
  useEffect(() => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setIsLocalFile(false);
    setIsAvailable(true);
    setAudioSrc(getSurahAudioUrl(surahNumber));
  }, [surahNumber]);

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
      audioRef.current.loop = loop;
    }
  }, [loop]);

  function togglePlay() {
    const audio = audioRef.current;
    if (!audio || !isAvailable) return;
    if (audio.paused) {
      audio.play().catch(() => {
        setIsPlaying(false);
      });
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
    <div className="bg-emerald-950 text-white rounded-2xl border border-gold-400/40 px-4 py-3 shadow-sm">
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="metadata"
        onCanPlay={() => setIsAvailable(true)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setIsAvailable(false);
          setIsPlaying(false);
        }}
      />

      {isAvailable ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-gold-400 hover:bg-gold-500 text-emerald-950 flex items-center justify-center shadow transition shrink-0"
              title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <div className="text-xs">
              <div className="font-bold text-gold-400 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5" />
                <span>{surahName}</span>
              </div>
              <div className="text-[11px] text-emerald-100/80">
                {isLocalFile ? 'ملف صوتي محلي' : 'تلاوة برواية ورش — الشيخ عمر القزابري'}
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
              title="تكرار السورة"
            >
              <Repeat className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-cream-200">
            <Volume2 className="w-4 h-4 text-gold-400 shrink-0" />
            <span>التلاوة الصوتية غير متوفرة لهذه السورة حالياً</span>
          </div>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 border border-gold-400/50 text-gold-300 font-bold cursor-pointer transition">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>اختيار ملف صوتي من الجهاز</span>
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
