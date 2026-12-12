import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SongCover } from './SongCover';
import { BpmBadge } from './BpmBadge';
import { PlayButton } from './PlayButton';
import { SongMenu } from './SongMenu';
import type { Song } from '@/types/song';

interface SongCardProps {
  song: Song;
  className?: string;
  /** Esconde o menu (ex.: carrossel da Home) */
  compact?: boolean;
}

/** Card grande (grade e carrosséis), no estilo "Your Playlists" da referência. */
export function SongCard({ song, className, compact = false }: SongCardProps) {
  return (
    <article className={cn('group relative', className)}>
      <Link
        to={`/musica/${song.id}`}
        className="block rounded-[22px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        <div className="relative overflow-hidden rounded-[22px] shadow-card transition-transform duration-200 group-hover:-translate-y-0.5">
          <SongCover title={song.title} rounded="rounded-[22px]" className="w-full" textClassName="text-4xl" />
          <BpmBadge bpm={song.bpm} className="absolute left-3 top-3" />
          {song.is_favorite && (
            <Heart
              className="absolute bottom-3 left-3 h-4 w-4 text-accent-bright"
              fill="currentColor"
              aria-label="Favorita"
            />
          )}
        </div>
        <div className="mt-3 min-w-0 pr-11">
          <h3 className="truncate font-sans text-[15px] font-bold text-ink">{song.title}</h3>
          <p className="truncate text-sm text-ink-muted">{song.artist || 'Artista não informado'}</p>
        </div>
      </Link>
      <PlayButton song={song} className="absolute bottom-[3.9rem] right-3" />
      {!compact && <SongMenu song={song} className="absolute -right-1 bottom-0" />}
    </article>
  );
}
