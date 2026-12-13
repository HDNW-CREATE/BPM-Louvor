import { Music2, Timer } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { usePlayer } from '@/features/player/PlayerProvider';
import { cn } from '@/lib/utils';

interface VolumeControlsProps {
  /** No metrônomo não há música tocando: mostra só o volume do clique */
  clickOnly?: boolean;
  className?: string;
}

/** Volume da música e do clique do BPM, separados, para um não atrapalhar o outro. */
export function VolumeControls({ clickOnly, className }: VolumeControlsProps) {
  const { volumes, setVolume, clickEnabled } = usePlayer();
  const rows = [
    { key: 'music', label: 'Música', icon: Music2 },
    { key: 'click', label: 'Clique (BPM)', icon: Timer },
  ] as const;

  return (
    <div className={cn('grid gap-1', className)} role="group" aria-label="Volume">
      {rows
        .filter((row) => !clickOnly || row.key === 'click')
        .map(({ key, label, icon: Icon }) => (
          <div key={key} className="flex items-center gap-3">
            <span className="flex w-[7.5rem] shrink-0 items-center gap-2 text-sm font-semibold text-ink">
              <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              {label}
            </span>
            <Slider
              min={0}
              max={100}
              step={5}
              value={[volumes[key]]}
              onValueChange={([value]) => setVolume(key, value)}
              thumbLabels={[key === 'music' ? 'Volume da música' : 'Volume do clique']}
            />
            <span className="tabular w-11 shrink-0 text-right text-xs font-semibold text-ink-muted">{volumes[key]}%</span>
          </div>
        ))}
      {!clickOnly && !clickEnabled && <p className="pb-1 text-xs text-ink-muted">O clique está desligado. Ligue para ouvir o BPM junto.</p>}
    </div>
  );
}
