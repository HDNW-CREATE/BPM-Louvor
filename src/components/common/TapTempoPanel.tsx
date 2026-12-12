import { useEffect } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { Hand, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTapTempo } from '@/hooks/useTapTempo';
import { formatBpm } from '@/lib/format';
import { cn } from '@/lib/utils';

interface TapTempoPanelProps {
  onUse: (bpm: number) => void;
  useLabel?: string;
  className?: string;
  /** Toque pela barra de espaço quando o painel está visível */
  keyboard?: boolean;
}

/** Botão grande "Toque no ritmo": média dos últimos 4 a 8 toques. */
export function TapTempoPanel({ onUse, useLabel = 'Usar este BPM', className, keyboard = false }: TapTempoPanelProps) {
  const { bpm, taps, stable, tap, reset } = useTapTempo();
  const controls = useAnimationControls();

  const handleTap = () => {
    tap();
    void controls.start({ scale: [1, 0.93, 1], transition: { duration: 0.18 } });
  };

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'KeyT') {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboard, tap]);

  const hint =
    taps === 0
      ? 'Toque acompanhando a batida da música.'
      : stable
        ? 'Pronto! Continue tocando para refinar.'
        : `Continue tocando… (${taps} de 4 toques)`;

  return (
    <div className={cn('flex flex-col items-center gap-4', className)}>
      <motion.button
        type="button"
        animate={controls}
        onPointerDown={(e) => {
          e.preventDefault();
          handleTap();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleTap();
          }
        }}
        aria-label="Toque no ritmo"
        className="relative flex h-36 w-36 select-none flex-col items-center justify-center rounded-full border border-accent/50 bg-card-feature text-ink shadow-glow transition-shadow hover:shadow-glow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50"
        style={{ touchAction: 'manipulation' }}
      >
        <Hand className="mb-1 h-7 w-7 text-accent-bright" />
        <span className="text-sm font-bold">Toque no ritmo</span>
      </motion.button>
      <div className="text-center" aria-live="polite">
        <p className={cn('tabular font-serif text-5xl font-semibold', stable ? 'text-ink' : 'text-ink-muted')}>
          {bpm != null ? formatBpm(bpm) : '—'}
          <span className="ml-1.5 font-sans text-base font-semibold text-ink-muted">BPM</span>
        </p>
        <p className="mt-1 text-sm text-ink-muted">{hint}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" onClick={reset} disabled={taps === 0}>
          <RotateCcw className="h-4 w-4" />
          Zerar
        </Button>
        <Button size="sm" disabled={!stable || bpm == null} onClick={() => bpm != null && onUse(bpm)}>
          {useLabel}
        </Button>
      </div>
    </div>
  );
}
