import { useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js';
import { beatTimes, markerStride } from '@/lib/audio/beatMarkers';
import { cn } from '@/lib/utils';

interface WaveformProps {
  /** URL do áudio (modo "só desenho", quando outra música está no player) */
  url?: string;
  /** Elemento de áudio compartilhado com o player global (modo tocando) */
  media?: HTMLMediaElement | null;
  tempo: number;
  offset: number;
  beatsPerBar: number;
  /** Clique na onda quando ela não controla o player: começa a tocar dali */
  onSeekRequest?: (time: number) => void;
  className?: string;
}

const COLORS = {
  wave: '#5C4535',
  progress: '#C8894D',
  cursor: '#E3AE72',
  beat: 'rgba(243, 231, 211, 0.18)',
  downbeat: 'rgba(227, 174, 114, 0.6)',
};

/** Forma de onda com a parte tocada em caramelo e marcadores finos de batida. */
export function Waveform({ url, media, tempo, offset, beatsPerBar, onSeekRequest, className }: WaveformProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const regionsRef = useRef<ReturnType<typeof RegionsPlugin.create> | null>(null);
  const seekRef = useRef(onSeekRequest);
  const [duration, setDuration] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [width, setWidth] = useState(0);

  useEffect(() => {
    seekRef.current = onSeekRequest;
  }, [onSeekRequest]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || (!media && !url)) return;
    setStatus('loading');
    const regions = RegionsPlugin.create();
    regionsRef.current = regions;
    const ws = WaveSurfer.create({
      container,
      height: 76,
      waveColor: COLORS.wave,
      progressColor: COLORS.progress,
      cursorColor: COLORS.cursor,
      cursorWidth: 2,
      barWidth: 2,
      barGap: 2,
      barRadius: 2,
      normalize: true,
      dragToSeek: Boolean(media),
      interact: true,
      plugins: [regions],
      ...(media ? { media } : { url }),
    });
    const offReady = ws.on('ready', (d) => {
      setDuration(d);
      setStatus('ready');
    });
    const offError = ws.on('error', () => setStatus('error'));
    const offInteraction = ws.on('interaction', (t) => {
      if (!media) seekRef.current?.(t);
    });
    return () => {
      offReady();
      offError();
      offInteraction();
      regionsRef.current = null;
      ws.destroy();
    };
  }, [url, media]);

  // Largura do container para decidir a densidade dos marcadores
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => setWidth(entries[0]?.contentRect.width ?? 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Marcadores de batida (plugin de regiões)
  useEffect(() => {
    const regions = regionsRef.current;
    if (!regions || status !== 'ready' || !(duration > 0) || !(tempo > 0)) return;
    regions.clearRegions();
    const stride = markerStride(width || 320, duration, tempo, beatsPerBar);
    const beats = beatTimes(tempo, offset, duration, { beatsPerBar, every: stride });
    for (const beat of beats) {
      regions.addRegion({
        start: beat.time,
        color: beat.downbeat || stride > 1 ? COLORS.downbeat : COLORS.beat,
        drag: false,
        resize: false,
      });
    }
  }, [status, duration, tempo, offset, beatsPerBar, width]);

  return (
    <div className={cn('relative', className)}>
      <div
        ref={containerRef}
        className={cn('waveform-host w-full transition-opacity', status !== 'ready' && 'opacity-0')}
        aria-label="Forma de onda da música"
        role="img"
      />
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center gap-[3px] overflow-hidden" aria-hidden="true">
          {Array.from({ length: 64 }, (_, i) => (
            <div
              key={i}
              className="skeleton w-[3px] shrink-0 rounded-full"
              style={{ height: `${20 + Math.abs(Math.sin(i * 0.7)) * 50}px` }}
            />
          ))}
        </div>
      )}
      {status === 'error' && (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-ink-muted">
          Não consegui desenhar a onda, mas a música toca normalmente.
        </p>
      )}
    </div>
  );
}
