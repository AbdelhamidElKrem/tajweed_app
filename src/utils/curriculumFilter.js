import { buildStarterCurriculum } from '../data/starterLessons';

/**
 * استخراج المسارات والدروس العامة من المنهج الافتراضي عند عدم التهيئة في قاعدة البيانات بعد.
 */
export function buildPublicFallbackData() {
  const { tracks, lessons } = buildStarterCurriculum();
  const publicTracks = tracks
    .filter((t) => t.visibility === 'public')
    .map((t) => ({
      ...t,
      id: `fallback_track_${t.key}`
    }));

  const publicTrackKeys = new Set(publicTracks.map((t) => t.key));
  const publicLessons = lessons
    .filter((l) => l.visibility === 'public' || publicTrackKeys.has(l.track_key))
    .map((l, idx) => ({
      ...l,
      id: `fallback_lesson_${idx + 1}`,
      track_id: `fallback_track_${l.track_key}`
    }));

  return { tracks: publicTracks, lessons: publicLessons };
}

/**
 * تصفية المسارات والدروس المتاحة للمستخدم بحسب حالة انتسابه لفوج وصلاحيات الظهور.
 */
export function filterCurriculumForStudent({
  tracks = [],
  lessons = [],
  supportsTracks = true,
  halqaId = null
}) {
  const tracksById = {};
  tracks.forEach((t) => {
    tracksById[t.id] = t;
  });

  if (!supportsTracks) {
    return {
      accessibleTracks: [],
      accessibleLessons: lessons,
      tracksById
    };
  }

  const accessibleLessons = lessons.filter((lesson) => {
    const parentTrack = lesson.track_id ? tracksById[lesson.track_id] : null;
    const effectiveVisibility =
      lesson.visibility || parentTrack?.visibility || 'halqa_only';

    if (effectiveVisibility === 'public') return true;
    if (!halqaId) return false;

    const targetIds = Array.isArray(lesson.target_halqa_ids)
      ? lesson.target_halqa_ids
      : [];
    return targetIds.length === 0 || targetIds.includes(halqaId);
  });

  const lessonTrackIds = new Set(
    accessibleLessons.map((l) => l.track_id).filter(Boolean)
  );

  const accessibleTracks = tracks.filter(
    (tr) => tr.visibility === 'public' || Boolean(halqaId) || lessonTrackIds.has(tr.id)
  );

  return { accessibleTracks, accessibleLessons, tracksById };
}
