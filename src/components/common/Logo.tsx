import { useState } from 'react';
import { Fish } from 'lucide-react';
import { cn } from '@/lib/utils';
import { mascotSrc } from '@/components/mascot/Mascot';

export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        className={cn('flex items-center justify-center rounded-full bg-sand/10 text-accent-bright', className)}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <Fish style={{ width: size * 0.6, height: size * 0.6 }} />
      </span>
    );
  }
  return (
    <img
      src={mascotSrc('principal')}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={cn('object-contain', className)}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}

export function Logo({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark size={size} />
      <span className="font-serif text-xl font-semibold text-ink">
        BPM <span className="text-accent">Louvor</span>
      </span>
    </span>
  );
}
