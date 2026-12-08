import { useCallback, useEffect, useState } from 'react';
import {
  computeSecondsUntilClockTime,
  computeSessionPhase,
  normalizeHalqaSettings
} from '../utils/pacingAndReminderHelper';

export function useSessionTimer(halqaSettings) {
  const norm = normalizeHalqaSettings(halqaSettings);
  const defaultSec = norm.session_duration_minutes * 60;

  const [totalSeconds, setTotalSeconds] = useState(defaultSec);
  const [remainingSeconds, setRemainingSeconds] = useState(defaultSec);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // تحديث المدة الافتراضية تلقائياً إذا لم يبدأ المؤقت بعد وتغيرت إعدادات الفوج
  useEffect(() => {
    if (!hasStarted && !isRunning) {
      const nextDefault = norm.session_duration_minutes * 60;
      setTotalSeconds(nextDefault);
      setRemainingSeconds(nextDefault);
    }
  }, [norm.session_duration_minutes, hasStarted, isRunning]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const id = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const toggleRun = useCallback(() => {
    setHasStarted(true);
    setIsRunning((prev) => {
      if (!prev && remainingSeconds <= 0) {
        setRemainingSeconds(totalSeconds);
      }
      return !prev;
    });
  }, [remainingSeconds, totalSeconds]);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setHasStarted(false);
    setTotalSeconds(defaultSec);
    setRemainingSeconds(defaultSec);
  }, [defaultSec]);

  const setEndTime = useCallback((hhmm) => {
    const res = computeSecondsUntilClockTime(hhmm);
    if (res.error) return res;
    setTotalSeconds(res.totalSeconds);
    setRemainingSeconds(res.totalSeconds);
    setHasStarted(true);
    setIsRunning(true);
    return { ok: true };
  }, []);

  const phaseInfo = computeSessionPhase({
    totalSeconds,
    remainingSeconds,
    hasStarted,
    openingMinutes: norm.opening_minutes,
    closingMinutes: norm.closing_minutes
  });

  return {
    totalSeconds,
    remainingSeconds,
    isRunning,
    hasStarted,
    phaseInfo,
    toggleRun,
    resetTimer,
    setEndTime
  };
}
