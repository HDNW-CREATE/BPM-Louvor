type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

let sharedContext: AudioContext | null = null;
let clickBus: GainNode | null = null;
let clickBusGain = 0.8;

/** Um único AudioContext para o app inteiro (metrônomo e clique sincronizado). */
export function getAudioContext(): AudioContext {
  if (!sharedContext || sharedContext.state === 'closed') {
    const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Ctor) throw new Error('Web Audio API indisponível');
    sharedContext = new Ctor({ latencyHint: 'interactive' });
    clickBus = null;
  }
  return sharedContext;
}

/** Precisa ser chamado a partir de um toque/clique do usuário (política de autoplay). */
export async function resumeAudioContext(): Promise<AudioContext> {
  const ctx = getAudioContext();
  // No iPhone, uma ligação deixa o estado em "interrupted", não em "suspended".
  if (ctx.state !== 'running') await ctx.resume();
  return ctx;
}

function getClickBus(ctx: AudioContext): GainNode {
  if (!clickBus || clickBus.context !== ctx) {
    clickBus = ctx.createGain();
    clickBus.gain.value = clickBusGain;
    clickBus.connect(ctx.destination);
  }
  return clickBus;
}

/** Volume do clique no app inteiro. Vale na hora, mesmo com o clique tocando. */
export function setClickGain(gain: number): void {
  clickBusGain = gain;
  if (clickBus) clickBus.gain.value = gain;
}

export type ClickLevel = 'strong' | 'medium' | 'weak';

const CLICK_FREQ: Record<ClickLevel, number> = { strong: 1760, medium: 1320, weak: 990 };
const CLICK_GAIN: Record<ClickLevel, number> = { strong: 0.95, medium: 0.7, weak: 0.55 };

/** Clique curto gerado com OscillatorNode (sem arquivos de áudio). */
export function scheduleClick(ctx: AudioContext, when: number, level: ClickLevel): void {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(CLICK_FREQ[level], when);
  env.gain.setValueAtTime(0.0001, when);
  env.gain.exponentialRampToValueAtTime(CLICK_GAIN[level], when + 0.002);
  env.gain.exponentialRampToValueAtTime(0.0001, when + 0.055);
  osc.connect(env);
  env.connect(getClickBus(ctx));
  osc.start(when);
  osc.stop(when + 0.07);
  osc.onended = () => {
    osc.disconnect();
    env.disconnect();
  };
}

/** Onde caem os acentos médios em cada tamanho de compasso (5 = 3+2, 7 = 4+3, os demais de 3 em 3). */
const MEDIUM_ACCENTS: Record<number, readonly number[]> = { 5: [3], 6: [3], 7: [4], 9: [3, 6], 12: [3, 6, 9] };

export function accentFor(beatInBar: number, beatsPerBar: number): ClickLevel {
  if (beatInBar === 0) return 'strong';
  if (MEDIUM_ACCENTS[beatsPerBar]?.includes(beatInBar)) return 'medium';
  return 'weak';
}
