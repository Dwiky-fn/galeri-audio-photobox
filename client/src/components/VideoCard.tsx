import { useState } from 'react';
import { Calendar, Clock, Play, VideoOff } from 'lucide-react';
import { GuestVideo } from '../types/video';
import { formatDuration, formatGuestLabel, formatRecordedDate } from '../utils/format';

interface VideoCardProps {
  video: GuestVideo;
  onSelect: (video: GuestVideo) => void;
}

export function VideoCard({ video, onSelect }: VideoCardProps) {
  const [imgError, setImgError] = useState(false);
  const guestLabel = formatGuestLabel(video.guestId);

  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      aria-label={`Putar video ${guestLabel}`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-stone-900">
        {!imgError ? (
          <img
            src={video.posterUrl}
            alt={`Thumbnail ${guestLabel}`}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-stone-800 text-stone-400">
            <VideoOff className="h-8 w-8" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent opacity-80 transition-opacity group-hover:opacity-90" />

        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow-lg backdrop-blur-sm transition-transform duration-200 group-hover:scale-110">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
        </div>

        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
          <Clock className="h-3 w-3" />
          {formatDuration(video.duration)}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-1.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight text-stone-900 group-hover:text-amber-800">
            {guestLabel}
          </h2>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium uppercase text-stone-600">
            {video.format}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-stone-500">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-stone-400" />
          <span>{formatRecordedDate(video.createdAt)}</span>
        </div>
      </div>
    </button>
  );
}
