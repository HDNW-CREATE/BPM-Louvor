import { Loader2, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PlayerControlsProps {
  playing: boolean;
  loading: boolean;
  repeat: boolean;
  onToggle: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onRepeat: () => void;
  canPrevious: boolean;
  canNext: boolean;
}

const sideButton =
  'flex h-12 w-12 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-35 disabled:hover:bg-transparent';

/** Controles: embaralhar (decorativo), anterior, play/pause grande com anel brilhante, próxima, repetir. */
export function PlayerControls({
  playing,
  loading,
  repeat,
  onToggle,
  onPrevious,
  onNext,
  onRepeat,
  canPrevious,
  canNext,
}: PlayerControlsProps) {
  return (
    <div className="flex items-center justify-between gap-1 sm:justify-center sm:gap-5">
      <button type="button" className={sideButton} aria-label="Embaralhar (em breve)" disabled>
        <Shuffle className="h-5 w-5" />
      </button>
      <button type="button" className={sideButton} aria-label="Música anterior" onClick={onPrevious} disabled={!canPrevious}>
        <SkipBack className="h-6 w-6" fill="currentColor" />
      </button>
      <button
        type="button"
        onClick={onToggle}
        aria-label={playing ? 'Pausar' : 'Tocar'}
        className="relative flex h-20 w-20 items-center justify-center rounded-full bg-accent-gradient text-bg shadow-glow-lg transition-transform hover:scale-[1.03] active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-bright/60"
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute -inset-2 rounded-full border-2 border-accent-bright/50',
            playing && 'motion-safe:animate-glow-pulse',
          )}
        />
        {loading ? (
          <Loader2 className="h-8 w-8 animate-spin" />
        ) : playing ? (
          <Pause className="h-8 w-8" fill="currentColor" />
        ) : (
          <Play className="ml-1 h-8 w-8" fill="currentColor" />
        )}
      </button>
      <button type="button" className={sideButton} aria-label="Próxima música" onClick={onNext} disabled={!canNext}>
        <SkipForward className="h-6 w-6" fill="currentColor" />
      </button>
      <button
        type="button"
        className={cn(sideButton, repeat && 'text-accent')}
        aria-label={repeat ? 'Desligar repetição' : 'Repetir música'}
        aria-pressed={repeat}
        onClick={onRepeat}
      >
        <Repeat className="h-5 w-5" />
      </button>
    </div>
  );
}
