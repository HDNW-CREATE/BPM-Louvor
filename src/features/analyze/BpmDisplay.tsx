import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, HelpCircle } from 'lucide-react';
import { formatBpm } from '@/lib/format';
import { cn } from '@/lib/utils';

interface BpmDisplayProps {
  bpm: number;
  highConfidence: boolean;
  sourceLabel: string;
}

/** Número do BPM bem grande, com brilho caramelo. */
export function BpmDisplay({ bpm, highConfidence, sourceLabel }: BpmDisplayProps) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative flex flex-col items-center">
      <div
        aria-hidden="true"
        className="absolute top-2 h-40 w-40 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(200,137,77,0.3) 0%, transparent 70%)' }}
      />
      <motion.p
        key={Math.round(bpm)}
        initial={reduceMotion ? false : { scale: 0.85, opacity: 0.4 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 18 }}
        className="tabular text-glow relative font-serif text-[88px] font-semibold leading-none text-ink sm:text-[96px]"
        aria-live="polite"
        aria-label={`${formatBpm(bpm)} BPM`}
      >
        {formatBpm(bpm)}
      </motion.p>
      <p className="relative mt-1 text-sm font-bold tracking-[0.3em] text-ink-muted" aria-hidden="true">
        BPM
      </p>
      <div className="relative mt-4 flex flex-wrap items-center justify-center gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold',
            highConfidence ? 'border-success/50 bg-success/15 text-success' : 'border-accent/50 bg-accent/15 text-accent-bright',
          )}
        >
          {highConfidence ? <CheckCircle2 className="h-3.5 w-3.5" /> : <HelpCircle className="h-3.5 w-3.5" />}
          {highConfidence ? 'Alta confiança' : 'Confira'}
        </span>
        <span className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted">
          {sourceLabel}
        </span>
      </div>
    </div>
  );
}
