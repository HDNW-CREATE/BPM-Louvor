import { clamp } from '@/lib/utils';
import { accentFor, resumeAudioContext, scheduleClick } from './audioContext';

/**
 * Agendador com "lookahead" (técnica clássica da Web Audio API):
 * a cada ~25 ms olhamos ~100 ms à frente e agendamos os cliques no relógio
 * do AudioContext, que é preciso. O relógio do JS só "acorda" o agendador.
 */
export const LOOKAHEAD_MS = 25;
export const SCHEDULE_AHEAD_S = 0.1;

class Ticker {
  private worker: Worker | null = null;
  private fallback: ReturnType<typeof setInterval> | null = null;
  private callback: (() => void) | null = null;

  start(intervalMs: number, callback: () => void): void {
    this.stop();
    this.callback = callback;
    try {
      this.worker ??= new Worker(new URL('./timer.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = () => this.callback?.();
      this.worker.postMessage({ type: 'start', intervalMs });
    } catch {
      this.worker = null;
      this.fallback = setInterval(() => this.callback?.(), intervalMs);
    }
  }

  stop(): void {
    this.worker?.postMessage({ type: 'stop' });
    if (this.fallback !== null) clearInterval(this.fallback);
    this.fallback = null;
    this.callback = null;
  }

  dispose(): void {
    this.stop();
    this.worker?.terminate();
    this.worker = null;
  }
}

export const METRONOME_MIN_BPM = 30;
export const METRONOME_MAX_BPM = 250;

export interface MetronomeOptions {
  bpm?: number;
  beatsPerBar?: number;
  /** Chamado quando a batida realmente soa (para acender as bolinhas) */
  onBeat?: (beatInBar: number) => void;
}

/** Metrônomo independente. */
export class Metronome {
  private ctx: AudioContext | null = null;
  private readonly ticker = new Ticker();
  private nextNoteTime = 0;
  private beatInBar = 0;
  private queue: { beat: number; time: number }[] = [];
  private rafId = 0;
  private bpmValue: number;
  private beatsPerBarValue: number;
  running = false;
  onBeat?: (beatInBar: number) => void;

  constructor(options: MetronomeOptions = {}) {
    this.bpmValue = clamp(options.bpm ?? 120, METRONOME_MIN_BPM, METRONOME_MAX_BPM);
    this.beatsPerBarValue = options.beatsPerBar ?? 4;
    this.onBeat = options.onBeat;
  }

  get bpm(): number {
    return this.bpmValue;
  }

  set bpm(value: number) {
    this.bpmValue = clamp(value, METRONOME_MIN_BPM, METRONOME_MAX_BPM);
  }

  get beatsPerBar(): number {
    return this.beatsPerBarValue;
  }

  set beatsPerBar(value: number) {
    this.beatsPerBarValue = Math.max(1, Math.round(value));
    if (this.beatInBar >= this.beatsPerBarValue) this.beatInBar = 0;
  }

  async start(): Promise<void> {
    if (this.running) return;
    this.ctx = await resumeAudioContext();
    this.running = true;
    this.beatInBar = 0;
    this.queue = [];
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    this.ticker.start(LOOKAHEAD_MS, this.schedule);
    this.schedule();
    this.rafId = requestAnimationFrame(this.draw);
  }

  stop(): void {
    this.running = false;
    this.ticker.stop();
    cancelAnimationFrame(this.rafId);
    this.queue = [];
  }

  dispose(): void {
    this.stop();
    this.ticker.dispose();
  }

  private schedule = (): void => {
    const ctx = this.ctx;
    if (!ctx || !this.running) return;
    // Se o agendador atrasou muito (aba em segundo plano), pula as notas perdidas.
    if (this.nextNoteTime < ctx.currentTime - 0.05) this.nextNoteTime = ctx.currentTime + 0.02;
    while (this.nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_S) {
      scheduleClick(ctx, this.nextNoteTime, accentFor(this.beatInBar, this.beatsPerBarValue));
      this.queue.push({ beat: this.beatInBar, time: this.nextNoteTime });
      this.nextNoteTime += 60 / this.bpmValue;
      this.beatInBar = (this.beatInBar + 1) % this.beatsPerBarValue;
    }
  };

  private draw = (): void => {
    const ctx = this.ctx;
    if (!ctx || !this.running) return;
    const now = ctx.currentTime;
    let last: number | null = null;
    while (this.queue.length > 0 && this.queue[0].time <= now) {
      last = this.queue.shift()!.beat;
    }
    if (last !== null) this.onBeat?.(last);
    this.rafId = requestAnimationFrame(this.draw);
  };
}

/**
 * Clique sincronizado com a música que está tocando num <audio>.
 * Converte o tempo da música para o relógio do AudioContext com um modelo linear
 * suavizado, o que evita tremidas quando o currentTime do elemento oscila.
 */
export class SyncedClick {
  private ctx: AudioContext | null = null;
  private readonly ticker = new Ticker();
  private nextBeat = 0;
  private anchorMedia = 0;
  private anchorCtx = 0;
  private needsResync = true;
  private tempo = 120;
  private offset = 0;
  private beatsPerBarValue = 4;
  running = false;

  constructor(private readonly media: HTMLMediaElement) {}

  setTiming(tempo: number, offset: number, beatsPerBar: number): void {
    if (!(tempo > 0)) return;
    this.tempo = tempo;
    this.offset = Number.isFinite(offset) ? Math.max(0, offset) : 0;
    this.beatsPerBarValue = Math.max(1, beatsPerBar);
    this.needsResync = true;
  }

  async start(): Promise<void> {
    if (this.running) return;
    this.ctx = await resumeAudioContext();
    this.running = true;
    this.needsResync = true;
    this.ticker.start(LOOKAHEAD_MS, this.tick);
  }

  stop(): void {
    this.running = false;
    this.ticker.stop();
  }

  dispose(): void {
    this.stop();
    this.ticker.dispose();
  }

  private tick = (): void => {
    const ctx = this.ctx;
    const media = this.media;
    if (!ctx || !this.running) return;
    if (media.paused || media.seeking || media.readyState < 2) {
      this.needsResync = true;
      return;
    }
    const rate = media.playbackRate || 1;
    const ctxNow = ctx.currentTime;
    const mediaNow = media.currentTime;
    const spb = 60 / this.tempo;

    const predicted = this.anchorMedia + (ctxNow - this.anchorCtx) * rate;
    const drift = mediaNow - predicted;
    if (this.needsResync || Math.abs(drift) > 0.25) {
      this.anchorMedia = mediaNow;
      this.anchorCtx = ctxNow;
      this.nextBeat = Math.max(0, Math.ceil((mediaNow - this.offset) / spb - 1e-6));
      this.needsResync = false;
    } else {
      // Correção suave: segue o elemento de áudio sem saltos.
      this.anchorMedia = predicted + drift * 0.1;
      this.anchorCtx = ctxNow;
    }

    const horizon = this.anchorMedia + SCHEDULE_AHEAD_S * rate;
    for (;;) {
      const beatTime = this.offset + this.nextBeat * spb;
      if (beatTime > horizon) break;
      const when = this.anchorCtx + (beatTime - this.anchorMedia) / rate;
      if (when >= ctxNow - 0.01) {
        scheduleClick(
          ctx,
          Math.max(when, ctxNow),
          accentFor(this.nextBeat % this.beatsPerBarValue, this.beatsPerBarValue),
        );
      }
      this.nextBeat += 1;
    }
  };
}
