import { useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';
import { formatCountdown } from '../utils/pacingAndReminderHelper';

export default function SessionPacingTimer({
  timer,
  compact = false,
  popoverUp = false
}) {
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [endClock, setEndClock] = useState('21:30');

  if (!timer) return null;

  const { remainingSeconds, isRunning, phaseInfo, toggleRun, resetTimer, setEndTime } =
    timer;

  return (
    <div className="relative inline-flex items-center gap-1.5 bg-emerald-950/85 border border-gold-400/50 rounded-xl px-2 py-1 text-white shadow-sm">
      <button
        type="button"
        onClick={toggleRun}
        className="w-6 h-6 rounded-lg bg-gold-400 hover:bg-gold-500 text-emerald-950 flex items-center justify-center shrink-0 transition"
        title={isRunning ? 'إيقاف المؤقت مؤقتاً' : 'بدء مؤقت الحصة'}
      >
        {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
      </button>

      <span
        dir="ltr"
        className="font-mono text-xs font-extrabold text-gold-300 tracking-wide px-1"
      >
        {formatCountdown(remainingSeconds)}
      </span>

      <span
        className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold shrink-0 ${phaseInfo.badgeClass} ${
          compact ? 'hidden sm:inline-block' : ''
        }`}
      >
        {phaseInfo.label}
      </span>

      <button
        type="button"
        onClick={() => setTimePickerOpen((v) => !v)}
        className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-gold-200 transition"
        title="ضبط وقت انتهاء الحصة تلقائياً (مثلاً 21:30)"
      >
        <Clock className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={resetTimer}
        className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-100 transition"
        title="إعادة ضبط المؤقت"
      >
        <RotateCcw className="w-3 h-3" />
      </button>

      {timePickerOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute left-0 z-[90] bg-white text-emerald-950 border-2 border-gold-400 rounded-2xl p-3 shadow-xl w-56 space-y-2 text-xs ${
            popoverUp ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <div className="font-extrabold text-emerald-950">
            ضبط وقت نهاية الحصة (يحسب المتبقي تلقائياً):
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="time"
              dir="ltr"
              value={endClock}
              onChange={(e) => setEndClock(e.target.value)}
              className="flex-1 px-2 py-1.5 rounded-lg border border-cream-300 bg-cream-50 font-bold"
            />
            <button
              type="button"
              onClick={() => {
                setEndTime(endClock);
                setTimePickerOpen(false);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-800 text-white font-extrabold"
            >
              ضبط
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
