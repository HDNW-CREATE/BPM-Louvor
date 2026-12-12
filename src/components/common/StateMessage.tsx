import type { ReactNode } from 'react';
import { Mascot, type MascotMood } from '@/components/mascot/Mascot';
import { cn } from '@/lib/utils';

interface StateMessageProps {
  mood: MascotMood;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  size?: number;
  className?: string;
}

/** Estado vazio / erro / espera, sempre com o peixinho na expressão certa. */
export function StateMessage({ mood, title, description, action, size = 150, className }: StateMessageProps) {
  return (
    <div className={cn('flex flex-col items-center px-4 py-10 text-center', className)} role="status">
      <Mascot mood={mood} size={size} float />
      <h2 className="mt-5 font-serif text-2xl font-semibold text-ink">{title}</h2>
      {description && <p className="mt-2 max-w-sm text-[15px] text-ink-muted">{description}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
