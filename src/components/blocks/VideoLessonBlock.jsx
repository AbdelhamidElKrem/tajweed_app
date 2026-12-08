import { PlaySquare } from 'lucide-react';

export function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
    /^([A-Za-z0-9_-]{11})$/
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m && m[1]) return m[1];
  }
  return null;
}

export default function VideoLessonBlock({ block }) {
  const videoId = extractYouTubeId(block.youtube_url);
  const startSec = Number(block.start_seconds);
  const endSec = Number(block.end_seconds);

  let embedUrl = videoId ? `https://www.youtube.com/embed/${videoId}?rel=0` : '';
  if (embedUrl && !Number.isNaN(startSec) && startSec > 0) {
    embedUrl += `&start=${Math.floor(startSec)}`;
  }
  if (embedUrl && !Number.isNaN(endSec) && endSec > 0) {
    embedUrl += `&end=${Math.floor(endSec)}`;
  }

  return (
    <div className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center">
            <PlaySquare className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-base sm:text-lg font-extrabold text-emerald-950">
              {block.title || 'مقطع فيديو تعليمي'}
            </h4>
            {(startSec > 0 || endSec > 0) && (
              <p className="text-[11px] text-gold-600 font-bold">
                مقطع محدد: {startSec > 0 ? `من الثانية ${startSec}` : 'من البداية'}{' '}
                {endSec > 0 ? `إلى الثانية ${endSec}` : ''}
              </p>
            )}
          </div>
        </div>
      </div>

      {videoId ? (
        <div className="w-full aspect-video rounded-2xl overflow-hidden border-2 border-gold-400/50 shadow-md bg-black">
          <iframe
            src={embedUrl}
            title={block.title || 'فيديو تعليمي'}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="bg-cream-50 border border-cream-300 rounded-2xl p-8 text-center text-xs text-gray-500">
          لم يُضف رابط فيديو YouTube صالح بعد.
        </div>
      )}

      {block.caption && (
        <div className="bg-cream-50 border border-cream-200 rounded-xl p-3.5 text-xs sm:text-sm text-gray-700 leading-relaxed">
          {block.caption}
        </div>
      )}
    </div>
  );
}
