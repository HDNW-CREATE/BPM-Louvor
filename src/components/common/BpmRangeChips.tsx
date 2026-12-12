import { Chip } from '@/components/ui/chip';
import { BPM_RANGES } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface BpmRangeChipsProps {
  value: string;
  onChange: (id: string) => void;
  className?: string;
}

/** Chips horizontais roláveis de faixa de BPM. */
export function BpmRangeChips({ value, onChange, className }: BpmRangeChipsProps) {
  return (
    <div className={cn('scroll-x -mx-4 gap-2 px-4 pb-1', className)} role="group" aria-label="Faixa de BPM">
      {BPM_RANGES.map((range) => (
        <Chip key={range.id} active={value === range.id} onClick={() => onChange(range.id)}>
          {range.label}
        </Chip>
      ))}
    </div>
  );
}
