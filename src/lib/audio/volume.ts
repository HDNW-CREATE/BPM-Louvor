import { clamp } from '@/lib/utils';
import { getAudioContext, resumeAudioContext, setClickGain } from './audioContext';

/** Posições dos controles de volume, de 0 a 100. */
export interface VolumeLevels {
  music: number;
  click: number;
}

/** O clique começa abaixo do máximo para sobrar espaço para aumentar. */
export const DEFAULT_VOLUMES: VolumeLevels = { music: 100, click: 70 };

/** Ganho do clique com o controle no máximo: o dobro do padrão. */
const MAX_CLICK_GAIN = 1.6;

/** O ouvido não é linear: com o quadrado, metade do controle soa perto de metade do volume. */
function curve(level: number): number {
  return (clamp(level, 0, 100) / 100) ** 2;
}

export function musicGain(level: number): number {
  return curve(level);
}

export function clickGain(level: number): number {
  return curve(level) * MAX_CLICK_GAIN;
}

/** Lê os volumes salvos; qualquer valor estranho volta ao padrão. */
export function parseVolumes(raw: string | null): VolumeLevels {
  let saved: Partial<VolumeLevels> | null = null;
  try {
    saved = raw ? (JSON.parse(raw) as Partial<VolumeLevels> | null) : null;
  } catch {
    // configuração corrompida: usa o padrão
  }
  const read = (key: keyof VolumeLevels) => {
    const value = saved?.[key];
    return typeof value === 'number' && Number.isFinite(value) ? clamp(Math.round(value), 0, 100) : DEFAULT_VOLUMES[key];
  };
  return { music: read('music'), click: read('click') };
}

/** iPhone e iPad ignoram `audio.volume`: lá só os botões do aparelho mudam o volume. */
function ignoresElementVolume(): boolean {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/**
 * Volume da música e do clique, um separado do outro.
 * No iPhone, a música passa pela Web Audio API para poder baixar. Isso só é ligado quando a
 * pessoa baixa a música, porque por esse caminho o iOS pode parar o som com a tela bloqueada.
 */
export class VolumeMixer {
  private readonly needsGraph = ignoresElementVolume();
  private musicNode: GainNode | null = null;
  private musicLevel = DEFAULT_VOLUMES.music;

  constructor(private readonly media: HTMLMediaElement) {
    // Sem isto, a Web Audio API recebe silêncio de áudios vindos de outro domínio (Supabase).
    if (this.needsGraph) media.crossOrigin = 'anonymous';
  }

  setClick(level: number): void {
    setClickGain(clickGain(level));
  }

  setMusic(level: number): void {
    this.musicLevel = level;
    if (!this.needsGraph) {
      this.media.volume = musicGain(level);
      return;
    }
    if (this.musicNode) this.musicNode.gain.value = musicGain(level);
    else if (!this.media.paused) this.prepareToPlay();
  }

  /** Chamar dentro do toque da pessoa, antes de `play()`. */
  prepareToPlay(): void {
    if (!this.needsGraph || (!this.musicNode && this.musicLevel >= 100)) return;
    if (!this.musicNode) {
      const ctx = getAudioContext();
      this.musicNode = ctx.createGain();
      this.musicNode.gain.value = musicGain(this.musicLevel);
      ctx.createMediaElementSource(this.media).connect(this.musicNode).connect(ctx.destination);
    }
    void resumeAudioContext();
  }
}
