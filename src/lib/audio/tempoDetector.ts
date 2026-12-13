/**
 * Detector de andamento próprio (sem IA e sem navegador: só contas, testável no Node).
 *
 * 1. Espectrograma → "envelope de ataques": quanto de energia NOVA aparece a cada 10 ms, em
 *    graves, médios e agudos. Assim piano, violão e voz contam, não só o bumbo.
 * 2. Autocorrelação em janelas de 12 s → de quanto em quanto tempo os ataques se repetem.
 * 3. Cada andamento de 45 a 200 BPM recebe uma nota. Metade e dobro têm as mesmas batidas; quem
 *    desempata é o padrão de bumbo/caixa e a faixa mais comum de andamento.
 * 4. O valor é refinado na música inteira e a fase dá o momento da primeira batida.
 */

export const MIN_TEMPO = 45;
export const MAX_TEMPO = 200;

/** Envelopes por segundo. */
const FPS = 100;
const FFT_SIZE = 1024;
const WINDOW_SECONDS = 12;
const WINDOW_HOP_SECONDS = 3;
const MAX_LAG_SECONDS = 5.6;
/** Abaixo disso não há batidas suficientes para medir. */
export const MIN_ANALYSIS_SECONDS = 5;

export interface TempoWindow {
  /** Início do trecho (s) */
  offset: number;
  /** Andamento preferido só nesse trecho; null quando ele não tem ritmo */
  tempo: number | null;
}

export interface TempoResult {
  tempo: number;
  /** Primeira batida (s), dentro do primeiro intervalo */
  offset: number;
  windows: TempoWindow[];
  /** Quão perto a metade/o dobro chegou da nota do vencedor (0 a 1) */
  rival: { relation: 'half' | 'double'; closeness: number } | null;
}

interface Envelopes {
  low: Float32Array;
  mid: Float32Array;
  high: Float32Array;
  all: Float32Array;
}

/** FFT radix-2 no próprio vetor. */
function createFft(size: number) {
  const cos = new Float64Array(size / 2);
  const sin = new Float64Array(size / 2);
  for (let i = 0; i < size / 2; i += 1) {
    cos[i] = Math.cos((2 * Math.PI * i) / size);
    sin[i] = Math.sin((2 * Math.PI * i) / size);
  }
  return (re: Float64Array, im: Float64Array) => {
    for (let i = 1, j = 0; i < size; i += 1) {
      let bit = size >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let len = 2; len <= size; len <<= 1) {
      const half = len >> 1;
      const step = size / len;
      for (let i = 0; i < size; i += len) {
        for (let k = 0; k < half; k += 1) {
          const c = cos[k * step];
          const s = sin[k * step];
          const a = i + k;
          const b = a + half;
          const tr = re[b] * c + im[b] * s;
          const ti = im[b] * c - re[b] * s;
          re[b] = re[a] - tr;
          im[b] = im[a] - ti;
          re[a] += tr;
          im[a] += ti;
        }
      }
    }
  };
}

/** Limites (Hz) das bandas: estreitas nos graves, largas nos agudos, como o ouvido. */
function bandEdges(sampleRate: number): number[] {
  const edges = [30];
  const top = Math.min(10000, sampleRate / 2);
  const binHz = sampleRate / FFT_SIZE;
  while (edges[edges.length - 1] < top) {
    const last = edges[edges.length - 1];
    edges.push(Math.max(last + binHz, last * 1.19));
  }
  return edges;
}

/** Tira a média local e nivela o volume, para um trecho alto não mandar na música inteira. */
function flatten(env: Float32Array): Float32Array {
  const n = env.length;
  const sum = new Float64Array(n + 1);
  const sumSq = new Float64Array(n + 1);
  for (let i = 0; i < n; i += 1) {
    sum[i + 1] = sum[i] + env[i];
    sumSq[i + 1] = sumSq[i] + env[i] * env[i];
  }
  const total = Math.sqrt(sumSq[n] / Math.max(1, n));
  const out = new Float32Array(n);
  const near = Math.round(FPS * 0.4);
  const far = FPS * 4;
  for (let i = 0; i < n; i += 1) {
    const a = Math.max(0, i - near);
    const b = Math.min(n, i + near + 1);
    const c = Math.max(0, i - far);
    const d = Math.min(n, i + far + 1);
    const mean = (sum[b] - sum[a]) / (b - a);
    const rms = Math.sqrt((sumSq[d] - sumSq[c]) / (d - c));
    const v = env[i] - mean;
    out[i] = v > 0 ? Math.min(8, v / (rms + 0.1 * total + 1e-9)) : 0;
  }
  return out;
}

function onsetEnvelopes(samples: Float32Array, sampleRate: number): Envelopes {
  const hop = sampleRate / FPS;
  const frames = Math.floor(samples.length / hop);
  const fft = createFft(FFT_SIZE);
  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);
  const hann = new Float64Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i += 1) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT_SIZE);

  const edges = bandEdges(sampleRate);
  const bands = edges.length - 1;
  const bandOfBin = new Int16Array(FFT_SIZE / 2).fill(-1);
  const binsInBand = new Float64Array(bands);
  for (let k = 1; k < FFT_SIZE / 2; k += 1) {
    const hz = (k * sampleRate) / FFT_SIZE;
    for (let b = 0; b < bands; b += 1) {
      if (hz >= edges[b] && hz < edges[b + 1]) {
        bandOfBin[k] = b;
        binsInBand[b] += 1;
        break;
      }
    }
  }

  let peak = 0;
  for (let i = 0; i < samples.length; i += 1) peak = Math.max(peak, Math.abs(samples[i]));
  const gain = peak > 0 ? 1 / peak : 0;

  const low = new Float32Array(frames);
  const mid = new Float32Array(frames);
  const high = new Float32Array(frames);
  // Compara com 2 quadros atrás (20 ms): pega ataques suaves de piano e violão.
  const LAG = 2;
  const history = Array.from({ length: LAG }, () => new Float64Array(bands));
  let current = new Float64Array(bands);

  for (let f = 0; f < frames; f += 1) {
    const start = Math.round(f * hop) - FFT_SIZE / 2;
    for (let i = 0; i < FFT_SIZE; i += 1) {
      const s = start + i;
      re[i] = s >= 0 && s < samples.length ? samples[s] * gain * hann[i] : 0;
      im[i] = 0;
    }
    fft(re, im);
    current.fill(0);
    for (let k = 1; k < FFT_SIZE / 2; k += 1) {
      const b = bandOfBin[k];
      if (b >= 0) current[b] += re[k] * re[k] + im[k] * im[k];
    }
    const old = history[f % LAG];
    for (let b = 0; b < bands; b += 1) {
      current[b] = binsInBand[b] > 0 ? Math.log1p(30 * Math.sqrt(current[b] / binsInBand[b])) : 0;
      if (f < LAG) continue;
      // Máximo com as bandas vizinhas: vibrato da voz não conta como ataque.
      const before = Math.max(old[b], b > 0 ? old[b - 1] : 0, b + 1 < bands ? old[b + 1] : 0);
      const rise = current[b] - before;
      if (rise <= 0) continue;
      if (edges[b] < 160) low[f] += rise;
      else if (edges[b] < 1800) mid[f] += rise;
      else high[f] += rise;
    }
    history[f % LAG] = current;
    current = old;
  }

  const flat = { low: flatten(low), mid: flatten(mid), high: flatten(high) };
  const all = new Float32Array(frames);
  for (let i = 0; i < frames; i += 1) all[i] = flat.low[i] + flat.mid[i] + 0.7 * flat.high[i];
  return { ...flat, all };
}

/** Autocorrelação normalizada de um trecho (1 = repetição perfeita). null se não há ataques. */
function autocorrelation(env: Float32Array, start: number, length: number, maxLag: number): Float32Array | null {
  // Suaviza ±30 ms: músico de verdade não toca cravado na grade.
  const x = new Float32Array(length);
  let mean = 0;
  for (let i = 0; i < length; i += 1) {
    const at = (k: number) => env[start + i + k] ?? 0;
    x[i] = (at(-3) + 2 * at(-2) + 3 * at(-1) + 4 * at(0) + 3 * at(1) + 2 * at(2) + at(3)) / 16;
    mean += x[i];
  }
  mean /= length;
  let energy = 0;
  for (let i = 0; i < length; i += 1) {
    x[i] -= mean;
    energy += x[i] * x[i];
  }
  if (energy / length < 1e-4) return null;
  const out = new Float32Array(maxLag + 1);
  for (let lag = 0; lag <= maxLag && lag < length; lag += 1) {
    let sum = 0;
    for (let i = lag; i < length; i += 1) sum += x[i] * x[i - lag];
    out[lag] = (sum / energy) * (length / (length - lag));
  }
  return out;
}

function at(curve: Float32Array, position: number): number {
  const i = Math.floor(position);
  if (i < 0 || i + 1 >= curve.length) return 0;
  return curve[i] + (curve[i + 1] - curve[i]) * (position - i);
}

/** Repetição no intervalo da batida e nos múltiplos (2, 3 e 4 batidas). */
function combScore(acf: Float32Array, tempo: number): number {
  const lag = (60 * FPS) / tempo;
  return 0.35 * at(acf, lag) + 0.3 * at(acf, 2 * lag) + 0.1 * at(acf, 3 * lag) + 0.25 * at(acf, 4 * lag);
}

/** Faixa em que a maioria dos louvores é contada: dentro dela nenhum andamento leva vantagem grande. */
const COMMON_LOW = 66;
const COMMON_HIGH = 138;

export function tempoPrior(tempo: number): number {
  const outside = tempo < COMMON_LOW ? Math.log2(COMMON_LOW / tempo) : Math.max(0, Math.log2(tempo / COMMON_HIGH));
  const center = Math.log2(tempo / 98);
  return Math.exp(-0.5 * (outside / 0.4) ** 2 - 0.5 * (center / 1.1) ** 2);
}

/** Acima disso a batida se divide em 3 (6/8). Em 4/4 o valor fica entre -0,3 e -0,6. */
const TRIPLET_MIN = -0.1;

const TEMPO_GRID: number[] = [];
for (let t = MIN_TEMPO; t <= MAX_TEMPO; t *= 1.005) TEMPO_GRID.push(t);

function bestTempo(score: (tempo: number) => number): { tempo: number; score: number } {
  let best = { tempo: 0, score: -Infinity };
  for (const tempo of TEMPO_GRID) {
    const s = score(tempo);
    if (s > best.score) best = { tempo, score: s };
  }
  return best;
}

/** Força da pulsação em `tempo` (0 a 1) e sua fase, num trecho do envelope. */
function pulse(env: Float32Array, start: number, end: number, tempo: number) {
  const step = (2 * Math.PI * tempo) / (60 * FPS);
  // Rotação incremental: evita um sin/cos por quadro.
  const cr = Math.cos(step);
  const ci = Math.sin(step);
  let c = Math.cos(step * start);
  let s = Math.sin(step * start);
  let re = 0;
  let im = 0;
  let total = 0;
  for (let i = start; i < end; i += 1) {
    re += env[i] * c;
    im += env[i] * s;
    total += env[i];
    const next = c * cr - s * ci;
    s = s * cr + c * ci;
    c = next;
  }
  return { strength: total > 0 ? Math.hypot(re, im) / total : 0, phase: Math.atan2(im, re) };
}

/** Força média da pulsação, medida em trechos para tolerar músicas que aceleram ou seguram. */
function averagePulse(env: Float32Array, tempo: number): number {
  const size = Math.min(env.length, FPS * WINDOW_SECONDS);
  let sum = 0;
  let count = 0;
  for (let start = 0; start + size <= env.length; start += size) {
    sum += pulse(env, start, start + size, tempo).strength;
    count += 1;
  }
  return count > 0 ? sum / count : 0;
}

/**
 * Bumbo e caixa alternados: no andamento certo, graves e agudos se revezam a cada batida (bumbo
 * no 1, caixa no 2). Positivo = revezam; negativo = caem juntos (o andamento é a metade); 0 = sem bateria.
 */
function backbeat(env: Envelopes, tempo: number): number {
  const size = Math.min(env.all.length, FPS * WINDOW_SECONDS);
  let sum = 0;
  let count = 0;
  for (let start = 0; start + size <= env.all.length; start += size) {
    const low = pulse(env.low, start, start + size, tempo / 2);
    const high = pulse(env.high, start, start + size, tempo / 2);
    sum -= Math.cos(low.phase - high.phase) * Math.sqrt(low.strength * high.strength);
    count += 1;
  }
  return count > 0 ? sum / count : 0;
}

/**
 * O que acontece ENTRE as batidas, comparado com o que acontece nelas (0 = nada, 1 = igual):
 * - `all` perto de 0: ninguém toca no "e" do tempo, sinal de que contamos rápido demais;
 * - `low` perto de 1: o bumbo também bate no "e", sinal de que contamos devagar demais;
 * - `triplet` positivo: a batida se divide em 3 e não em 2, como no 6/8.
 */
function offbeat(env: Envelopes, tempo: number): { all: number; low: number; triplet: number } {
  const size = Math.min(env.all.length, FPS * WINDOW_SECONDS);
  const period = (60 * FPS) / tempo;
  const bins = 24;
  const sums = { all: 0, low: 0, triplet: 0 };
  let count = 0;
  for (let start = 0; start + size <= env.all.length; start += size) {
    const all = new Float64Array(bins);
    const low = new Float64Array(bins);
    for (let i = start; i < start + size; i += 1) {
      const bin = Math.floor(((i / period) % 1) * bins) % bins;
      all[bin] += env.all[i];
      low[bin] += env.low[i];
    }
    const near = (profile: Float64Array, center: number) => {
      let sum = 0;
      for (let k = -2; k <= 2; k += 1) sum += profile[(center + k + bins) % bins];
      return sum;
    };
    let beat = 0;
    for (let i = 1; i < bins; i += 1) if (near(all, i) + near(low, i) > near(all, beat) + near(low, beat)) beat = i;
    const split = (profile: Float64Array) => {
      const on = near(profile, beat);
      const half = near(profile, (beat + 12) % bins);
      const thirdA = near(profile, (beat + 8) % bins);
      const thirdB = near(profile, (beat + 16) % bins);
      const floor = Math.min(near(profile, (beat + 6) % bins), near(profile, (beat + 18) % bins), on);
      const span = on - floor;
      if (span < 1e-6) return { off: 1, triplet: 0 };
      const scale = (v: number) => Math.min(1, Math.max(0, (v - floor) / span));
      return {
        off: Math.max(scale(half), scale(thirdA), scale(thirdB)),
        triplet: (Math.min(thirdA, thirdB) - half) / on,
      };
    };
    const everything = split(all);
    sums.all += everything.off;
    sums.triplet += everything.triplet;
    sums.low += split(low).off;
    count += 1;
  }
  return { all: sums.all / count, low: sums.low / count, triplet: sums.triplet / count };
}

/** Afina o andamento: primeiro por trechos, depois (se a música é estável) nela inteira. */
function refineTempo(env: Float32Array, rough: number): { tempo: number; steadiness: number } {
  const frames = env.length;
  const size = Math.min(frames, FPS * 20);
  const starts: number[] = [];
  for (let s = 0; s + size <= frames; s += Math.max(1, size >> 1)) starts.push(s);

  const search = (center: number, spread: number, steps: number, score: (tempo: number) => number) => {
    let best = center;
    let bestScore = -Infinity;
    for (let i = -steps; i <= steps; i += 1) {
      const tempo = center * (1 + (spread * i) / steps);
      const s = score(tempo);
      if (s > bestScore) {
        bestScore = s;
        best = tempo;
      }
    }
    return { tempo: best, score: bestScore };
  };
  const harmonics = (start: number, end: number, tempo: number) =>
    pulse(env, start, end, tempo).strength + 0.7 * pulse(env, start, end, tempo * 2).strength;

  const local = search(rough, 0.03, 60, (tempo) => {
    let sum = 0;
    for (const s of starts) sum += harmonics(s, s + size, tempo);
    return sum / starts.length;
  });
  // Passo fino o bastante para errar menos de ~1/20 de batida no fim da música.
  const beats = (frames / FPS / 60) * local.tempo;
  const spread = 0.006;
  const whole = search(local.tempo, spread, Math.ceil(spread * beats * 20), (tempo) => harmonics(0, frames, tempo));
  const steadiness = local.score > 0 ? whole.score / local.score : 0;
  return { tempo: steadiness > 0.6 ? whole.tempo : local.tempo, steadiness };
}

/** Dobra o envelope sobre uma batida e acha onde os ataques se concentram. */
function beatOffset(env: Envelopes, tempo: number): number {
  const bins = 64;
  const profile = new Float64Array(bins);
  const period = (60 * FPS) / tempo;
  for (let i = 0; i < env.all.length; i += 1) {
    const phase = (i / period) % 1;
    profile[Math.floor(phase * bins) % bins] += env.all[i] + env.low[i];
  }
  let best = 0;
  let bestSum = -Infinity;
  for (let i = 0; i < bins; i += 1) {
    let sum = 0;
    for (let k = -3; k <= 3; k += 1) sum += profile[(i + k + bins) % bins] * (4 - Math.abs(k));
    if (sum > bestSum) {
      bestSum = sum;
      best = i;
    }
  }
  return ((best + 0.5) / bins) * (60 / tempo);
}

/** Andamento e primeira batida de um áudio mono. null quando não há ritmo (ou é curto demais). */
export function detectTempo(samples: Float32Array, sampleRate: number): TempoResult | null {
  if (samples.length < sampleRate * MIN_ANALYSIS_SECONDS) return null;
  const env = onsetEnvelopes(samples, sampleRate);
  const frames = env.all.length;

  const size = Math.min(frames, WINDOW_SECONDS * FPS);
  const maxLag = Math.min(size - 1, Math.round(MAX_LAG_SECONDS * FPS));
  const average = new Float32Array(maxLag + 1);
  const windows: TempoWindow[] = [];
  let voices = 0;
  for (let start = 0; start + size <= frames; start += WINDOW_HOP_SECONDS * FPS) {
    const acf = autocorrelation(env.all, start, size, maxLag);
    if (!acf) {
      windows.push({ offset: start / FPS, tempo: null });
      continue;
    }
    const best = bestTempo((t) => Math.max(0, combScore(acf, t)) ** 2 * tempoPrior(t));
    const clear = best.score > 0.004;
    windows.push({ offset: start / FPS, tempo: clear ? best.tempo : null });
    if (!clear) continue;
    // Trechos com pulso claro pesam mais que introdução solta ou ministração.
    const weight = Math.sqrt(best.score);
    for (let i = 0; i <= maxLag; i += 1) average[i] += acf[i] * weight;
    voices += weight;
  }
  if (voices === 0) return null;
  for (let i = 0; i <= maxLag; i += 1) average[i] /= voices;

  const base = (tempo: number) => Math.max(0, combScore(average, tempo)) ** 2 * tempoPrior(tempo);
  const first = bestTempo(base);

  // Candidatos que usam as mesmas batidas do primeiro colocado.
  const nearBest = (center: number) => {
    let best = center;
    for (let k = -8; k <= 8; k += 1) {
      const t = center * (1 + k * 0.0025);
      if (combScore(average, t) > combScore(average, best)) best = t;
    }
    return best;
  };
  const inRange = (t: number) => t >= MIN_TEMPO && t <= MAX_TEMPO;
  // Primeiro a "família" (3 contra 2 é outra música); depois metade/dobro dentro dela.
  // Num 6/8, contar de 2 em 2 colcheias também "repete", mas nada pulsa de verdade nesse andamento.
  const families = [1, 0.5, 2, 2 / 3, 3 / 2, 1 / 3, 3]
    .map((ratio) => first.tempo * ratio)
    .filter(inRange)
    .map(nearBest)
    .map((tempo) => ({ tempo, pulse: averagePulse(env.all, tempo) }));
  const strongest = Math.max(1e-9, ...families.map((f) => f.pulse));
  const root = families
    .map((f) => ({ tempo: f.tempo, score: base(f.tempo) * (0.2 + f.pulse / strongest) }))
    .reduce((a, b) => (b.score > a.score ? b : a)).tempo;

  const candidates = [1, 0.5, 2, 1 / 3]
    .map((ratio) => ({ ratio, tempo: root * ratio }))
    .filter((c) => inRange(c.tempo))
    .map(({ ratio, tempo: center }) => {
      const tempo = nearBest(center);
      const comb = Math.max(0, combScore(average, tempo));
      const drums = backbeat(env, tempo);
      const between = offbeat(env, tempo);
      // Um terço do andamento só faz sentido se a batida realmente se divide em 3.
      const compound = between.triplet > TRIPLET_MIN;
      const score =
        (ratio === 1 / 3 && !compound ? 0 : 1) *
        comb ** 2 *
        tempoPrior(tempo) *
        Math.exp(Math.max(-0.6, Math.min(0.6, 7 * drums))) *
        (0.5 + 0.5 * Math.min(1, between.all / 0.4)) *
        (1 - 0.4 * between.low ** 2);
      return { tempo, score };
    })
    .sort((a, b) => b.score - a.score);

  let winner = candidates[0];
  let refined = refineTempo(env.all, winner.tempo);
  // Estúdio grava com metrônomo em número inteiro: 62,5 cravado é uma música de 125.
  const faster = candidates.find((c) => Math.abs(c.tempo / winner.tempo - 2) < 0.05);
  const distanceToHalf = Math.abs((refined.tempo % 1) - 0.5);
  const studioDouble = refined.steadiness > 0.76 && distanceToHalf < 0.03 && refined.tempo * 2 < 160;
  if (studioDouble && faster && faster.score > 0.45 * winner.score) {
    winner = faster;
    refined = refineTempo(env.all, refined.tempo * 2);
  }

  let rival: TempoResult['rival'] = null;
  for (const c of candidates) {
    const ratio = c.tempo / winner.tempo;
    const relation = Math.abs(ratio - 2) < 0.1 ? 'double' : Math.abs(ratio - 0.5) < 0.03 ? 'half' : null;
    if (relation && !rival) rival = { relation, closeness: Math.min(1, c.score / winner.score) };
  }
  const tempo = refined.tempo;
  return { tempo, offset: beatOffset(env, tempo), windows, rival };
}
