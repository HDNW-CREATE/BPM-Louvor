import { MAX_VIDEO_DECODE_BYTES, VIDEO_EXTENSIONS } from '@/lib/constants';
import { fileExtension } from '@/lib/format';
import { AudioDecodeError, decodeToMono } from './decode';
import { extractMp4Audio, NoAudioTrackError } from './mp4Audio';

export { NoAudioTrackError };

/** Problema ao tirar o som de um vídeo, com mensagem pronta para mostrar. */
export class VideoAudioError extends Error {
  constructor(
    public readonly title: string,
    message: string,
  ) {
    super(message);
    this.name = 'VideoAudioError';
  }
}

/** Taxa do WAV gerado quando o navegador decodifica o vídeo inteiro: boa para ouvir e leve para salvar. */
const FALLBACK_SAMPLE_RATE = 32000;

export function isVideoFile(file: File): boolean {
  const ext = fileExtension(file.name);
  if (ext in VIDEO_EXTENSIONS) return true;
  // WEBM pode ser só áudio: segue pelo caminho normal de áudio.
  return ext !== 'webm' && file.type.startsWith('video/');
}

function baseName(fileName: string): string {
  const base = fileName.replace(/\.[^./\\]+$/, '').trim();
  return base || 'video';
}

/** PCM 16 bits, mono. */
export function encodeWavMono(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(at + i, value.charCodeAt(i));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, dataBytes, true);
  let at = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(at, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    at += 2;
  }
  return buffer;
}

/**
 * Devolve um arquivo só de áudio com o som do vídeo. O resto do app (análise, prévia,
 * salvar na biblioteca) trata esse arquivo como uma música qualquer.
 */
export async function extractAudioFromVideo(file: File): Promise<File> {
  const base = baseName(file.name);

  try {
    const extracted = await extractMp4Audio(file);
    if (extracted) return new File([extracted.data], `${base}.${extracted.ext}`, { type: extracted.mime });
  } catch (error) {
    if (error instanceof NoAudioTrackError) {
      throw new VideoAudioError('Esse vídeo não tem som', 'Escolha um vídeo em que dê para ouvir a música.');
    }
    // Arquivo que não é MP4/MOV de verdade: o navegador tenta abaixo.
  }

  if (file.size > MAX_VIDEO_DECODE_BYTES) {
    throw new VideoAudioError(
      'Não consegui tirar o som desse vídeo',
      'Esse formato de vídeo precisa ser aberto inteiro e ele é grande demais. Tente um vídeo MP4 ou MOV, ou um trecho menor.',
    );
  }

  try {
    const buffer = await decodeToMono(file, FALLBACK_SAMPLE_RATE);
    const wav = encodeWavMono(buffer.getChannelData(0), buffer.sampleRate);
    return new File([wav], `${base}.wav`, { type: 'audio/wav' });
  } catch (error) {
    if (error instanceof AudioDecodeError && error.message === 'O arquivo está vazio.') {
      throw new VideoAudioError('Esse vídeo não tem som', 'Escolha um vídeo em que dê para ouvir a música.');
    }
    throw new VideoAudioError(
      'Não consegui tirar o som desse vídeo',
      'Tente um vídeo MP4 ou MOV (os do celular costumam ser assim) ou envie a música em MP3.',
    );
  }
}
