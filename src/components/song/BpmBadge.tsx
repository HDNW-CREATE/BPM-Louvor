import { cn } from '@/lib/utils';
import { formatBpm } from '@/lib/format';

interface BpmBadgeProps {
  bpm: number;
  className?: string;
  size?: 'sm' | 'md';
}

export function BpmBadge({ bpm, className, size = 'sm' }: BpmBadgeProps) {
  return (
    <span
      className={cn(
        'tabular inline-flex items-baseline gap-1 rounded-full border border-accent/40 bg-bg/75 font-bold text-accent-bright backdrop-blur-sm',
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm',
        className,
      )}
      aria-label={`${formatBpm(bpm)} BPM`}
    >
      {formatBpm(bpm)}
      <span className="text-[0.7em] font-semibold tracking-wider text-ink-muted">BPM</span>
    </span>
  );
}
