import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { SongCover } from '@/components/song/SongCover';
import { beatPhase } from '@/lib/audio/beatMarkers';
import { cn } from '@/lib/utils';

interface VinylProps {
  title: string;
  playing: boolean;
  /** Elemento de áudio que está tocando ESTA música (para pulsar no ritmo) */
  media: HTMLMediaElement | null;
  tempo: number;
  offset: number;
  className?: string;
}

/** Disco de vinil girando, com braço de toca-discos e brilho que pulsa a cada batida. */
export function Vinyl({ title, playing, media, tempo, offset, className }: VinylProps) {
  const reduceMotion = useReducedMotion();
  const glowRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glow = glowRef.current;
    const ring = ringRef.current;
    if (!glow || !ring) return;
    if (!playing || !media || reduceMotion || !(tempo > 0)) {
      glow.style.opacity = '0.45';
      glow.style.transform = 'scale(1)';
      ring.style.opacity = '0.35';
      return;
    }
    let raf = 0;
    const loop = () => {
      const phase = beatPhase(media.currentTime, tempo, offset);
      const intensity = Math.exp(-phase * 5.5);
      glow.style.opacity = String(0.35 + 0.55 * intensity);
      glow.style.transform = `scale(${1 + 0.05 * intensity})`;
      ring.style.opacity = String(0.25 + 0.65 * intensity);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, media, tempo, offset, reduceMotion]);

  return (
    <div className={cn('relative mx-auto aspect-square w-full max-w-[320px] lg:max-w-[380px]', className)}>
      {/* Brilho caramelo atrás do disco */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="absolute inset-[-12%] rounded-full transition-opacity duration-300 will-change-transform"
        style={{
          background: 'radial-gradient(circle, rgba(200,137,77,0.55) 0%, rgba(200,137,77,0.18) 42%, transparent 68%)',
          opacity: 0.45,
        }}
      />

      {/* Disco */}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-[6%] rounded-full shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)]',
          !reduceMotion && 'animate-[spin_5s_linear_infinite]',
        )}
        style={{
          animationPlayState: playing ? 'running' : 'paused',
          background:
            'repeating-radial-gradient(circle at center, #15100c 0px, #15100c 2px, #221812 3px, #15100c 4px), radial-gradient(circle, #2a1f17 0%, #0f0b08 100%)',
        }}
      >
        {/* Reflexo */}
        <div
          className="absolute inset-0 rounded-full opacity-70"
          style={{
            background:
              'conic-gradient(from 30deg, transparent 0deg, rgba(243,231,211,0.10) 40deg, transparent 90deg, transparent 180deg, rgba(243,231,211,0.08) 220deg, transparent 270deg)',
          }}
        />
        {/* Borda com brilho que pulsa */}
        <div
          ref={ringRef}
          className="absolute inset-0 rounded-full border-2 border-accent-bright/70 shadow-[0_0_30px_rgba(227,174,114,0.6),inset_0_0_20px_rgba(227,174,114,0.25)]"
          style={{ opacity: 0.35 }}
        />
        {/* Selo central com a capa gerada */}
        <div className="absolute inset-[31%] overflow-hidden rounded-full border-4 border-bg shadow-[0_0_0_2px_rgba(200,137,77,0.5)]">
          <SongCover title={title} className="h-full w-full" rounded="rounded-full" textClassName="text-2xl" showIcon={false} />
        </div>
        <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg shadow-[inset_0_1px_2px_rgba(0,0,0,0.8)]" />
      </div>

      {/* Braço do toca-discos */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 160"
        className="absolute -right-[4%] -top-[6%] h-[62%] origin-[78%_12%] drop-shadow-[0_8px_12px_rgba(0,0,0,0.6)] transition-transform duration-700 ease-out"
        style={{ transform: playing ? 'rotate(0deg)' : 'rotate(-22deg)' }}
      >
        <defs>
          <linearGradient id="braco" x1="0" x2="1">
            <stop offset="0%" stopColor="#E8D9C0" />
            <stop offset="100%" stopColor="#8C7B66" />
          </linearGradient>
        </defs>
        <circle cx="78" cy="18" r="14" fill="#3A2A1F" stroke="#C8894D" strokeWidth="2" />
        <circle cx="78" cy="18" r="5" fill="#E3AE72" />
        <path d="M78 22 L74 110 L46 140" fill="none" stroke="url(#braco)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="32" y="134" width="22" height="14" rx="3" transform="rotate(-40 43 141)" fill="#C8894D" />
      </svg>
    </div>
  );
}
