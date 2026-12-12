import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/lib/format';
import { keyLabel } from '@/lib/constants';
import { SongCover } from './SongCover';
import { BpmBadge } from './BpmBadge';
import { PlayButton } from './PlayButton';
import { SongMenu } from './SongMenu';
import type { Song } from '@/types/song';

export function SongListItem({ song, className }: { song: Song; className?: string }) {
  const details = [keyLabel(song.musical_key), song.time_signature, formatDuration(song.duration_seconds)]
    .filter(Boolean)
    .join(' · ');
  return (
    <article
      className={cn(
        'flex items-center gap-3 rounded-2xl border border-transparent bg-surface/60 p-2 pr-1 transition-colors hover:border-line hover:bg-surface',
        className,
      )}
    >
      <Link
        to={`/musica/${song.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <SongCover title={song.title} className="h-14 w-14 shrink-0" rounded="rounded-xl" textClassName="text-lg" showIcon={false} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate font-sans text-[15px] font-bold text-ink">{song.title}</h3>
            {song.is_favorite && (
              <Heart className="h-3.5 w-3.5 shrink-0 text-accent-bright" fill="currentColor" aria-label="Favorita" />
            )}
          </div>
          <p className="truncate text-sm text-ink-muted">{song.artist || 'Artista não informado'}</p>
          <p className="truncate text-xs text-ink-muted/80">{details}</p>
        </div>
        <BpmBadge bpm={song.bpm} className="shrink-0" />
      </Link>
      <PlayButton song={song} size="sm" />
      <SongMenu song={song} />
    </article>
  );
}
