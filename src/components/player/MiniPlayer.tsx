import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Loader2, Pause, Play, X } from 'lucide-react';
import { SongCover } from '@/components/song/SongCover';
import { usePlayer, usePlayerTime } from '@/features/player/PlayerProvider';
import { formatBpm } from '@/lib/format';
import { cn } from '@/lib/utils';

function ProgressLine() {
  const { currentTime, duration } = usePlayerTime();
  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  return (
    <div className="absolute inset-x-4 top-0 h-[3px] overflow-hidden rounded-full bg-line/70" aria-hidden="true">
      <div className="h-full rounded-full bg-accent shadow-glow-sm" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Mini-player fixo acima da navegação inferior. */
export function MiniPlayer({ hidden }: { hidden?: boolean }) {
  const navigate = useNavigate();
  const { track, isPlaying, isLoading, toggle, stop } = usePlayer();
  const visible = Boolean(track) && !hidden;

  return (
    <AnimatePresence>
      {visible && track && (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={cn(
            'fixed inset-x-3 z-40 mx-auto max-w-3xl',
            'bottom-[calc(var(--nav-height)+env(safe-area-inset-bottom)+8px)]',
            'lg:bottom-5 lg:left-[calc(260px+1.5rem)] lg:right-6 lg:max-w-4xl',
          )}
        >
          <div
            className="relative flex h-[var(--mini-player-height)] items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface/95 px-2.5 shadow-card backdrop-blur"
            aria-label="Mini-player"
            role="region"
          >
            <ProgressLine />
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              onClick={() => navigate(track.songId ? `/musica/${track.songId}` : '/analisar')}
              aria-label={`Abrir player de ${track.title}`}
            >
              <SongCover
                title={track.title}
                className={cn('h-11 w-11 shrink-0', isPlaying && 'motion-safe:animate-spin-slow')}
                rounded="rounded-full"
                textClassName="text-sm"
                showIcon={false}
              />
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-bold text-ink">{track.title}</span>
                <span className="block truncate text-xs text-ink-muted">
                  {track.artist || 'Sua biblioteca'} · <span className="tabular text-accent-bright">{formatBpm(track.bpm)} BPM</span>
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => void toggle()}
              aria-label={isPlaying ? 'Pausar' : 'Tocar'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-glow-sm transition-transform hover:bg-accent-bright active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5" fill="currentColor" />
              ) : (
                <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
              )}
            </button>
            <button
              type="button"
              onClick={stop}
              aria-label="Fechar player"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
