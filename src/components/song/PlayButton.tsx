import { Loader2, Pause, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlayer } from '@/features/player/PlayerProvider';
import type { Song } from '@/types/song';

interface PlayButtonProps {
  song: Song;
  className?: string;
  size?: 'sm' | 'md';
}

/** Botão de play circular caramelo usado nos cards. */
export function PlayButton({ song, className, size = 'md' }: PlayButtonProps) {
  const { track, isPlaying, isLoading, playSong, pause } = usePlayer();
  const isCurrent = track?.songId === song.id;
  const playing = isCurrent && isPlaying;
  const loading = isCurrent && isLoading;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (playing) pause();
        else void playSong(song);
      }}
      aria-label={playing ? `Pausar ${song.title}` : `Tocar ${song.title}`}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-glow-sm transition-all hover:scale-105 hover:bg-accent-bright hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright focus-visible:ring-offset-2 focus-visible:ring-offset-bg active:scale-95',
        size === 'md' ? 'h-11 w-11' : 'h-11 w-11 sm:h-10 sm:w-10',
        className,
      )}
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : playing ? (
        <Pause className="h-5 w-5" fill="currentColor" />
      ) : (
        <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
      )}
    </button>
  );
}
