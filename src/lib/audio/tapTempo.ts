export interface TapTempoOptions {
  /** Zera a contagem se ficar esse tempo sem tocar (ms) */
  resetAfterMs?: number;
  /** Quantos toques entram na média */
  maxTaps?: number;
  /** Mínimo de toques para considerar o resultado confiável */
  minTaps?: number;
}

export interface TapTempoState {
  /** BPM com 1 casa decimal, ou null se ainda não há toques suficientes */
  bpm: number | null;
  taps: number;
  stable: boolean;
}

/**
 * Tap tempo: média dos intervalos entre os últimos 4 a 8 toques.
 * Se passar 2 s sem tocar, o próximo toque começa uma nova contagem.
 */
export class TapTempo {
  private times: number[] = [];
  private readonly resetAfterMs: number;
  private readonly maxTaps: number;
  private readonly minTaps: number;

  constructor(options: TapTempoOptions = {}) {
    this.resetAfterMs = options.resetAfterMs ?? 2000;
    this.maxTaps = options.maxTaps ?? 8;
    this.minTaps = options.minTaps ?? 4;
  }

  tap(now: number = performance.now()): TapTempoState {
    const last = this.times[this.times.length - 1];
    if (last !== undefined && (now - last > this.resetAfterMs || now < last)) {
      this.times = [];
    }
    this.times.push(now);
    if (this.times.length > this.maxTaps) {
      this.times = this.times.slice(this.times.length - this.maxTaps);
    }
    return this.state();
  }

  reset(): void {
    this.times = [];
  }

  state(): TapTempoState {
    const n = this.times.length;
    if (n < 2) return { bpm: null, taps: n, stable: false };
    const span = this.times[n - 1] - this.times[0];
    const avgInterval = span / (n - 1);
    if (avgInterval <= 0) return { bpm: null, taps: n, stable: false };
    const bpm = Math.round((60000 / avgInterval) * 10) / 10;
    return { bpm, taps: n, stable: n >= this.minTaps };
  }
}
