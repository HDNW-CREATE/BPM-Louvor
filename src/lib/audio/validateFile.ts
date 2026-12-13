import { AUDIO_EXTENSIONS, MAX_FILE_SIZE_BYTES, MAX_VIDEO_FILE_SIZE_BYTES, VIDEO_EXTENSIONS } from '@/lib/constants';
import { fileExtension } from '@/lib/format';

export interface FileProblem {
  title: string;
  message: string;
}

/** Tipos que alguns navegadores informam para áudio mesmo não começando com "audio/". */
const TOLERATED_TYPES = new Set(['', 'application/octet-stream', 'video/webm', 'video/ogg', 'video/mp4']);

const WRONG_TYPE: FileProblem = {
  title: 'Esse arquivo não é de música nem de vídeo',
  message: 'Envie uma música (MP3, WAV, M4A, AAC, OGG, FLAC ou WEBM) ou um vídeo (MP4, MOV, M4V ou 3GP).',
};

const EMPTY: FileProblem = { title: 'O arquivo está vazio', message: 'Escolha outro arquivo.' };

/** Valida tipo e tamanho antes de qualquer coisa. Aceita áudio e vídeo (do vídeo, só o som é usado). */
export function validateAudioFile(file: File): FileProblem | null {
  const ext = fileExtension(file.name);

  if (ext in VIDEO_EXTENSIONS) {
    if (file.type && !file.type.startsWith('video/') && !file.type.startsWith('audio/') && !TOLERATED_TYPES.has(file.type)) {
      return WRONG_TYPE;
    }
    if (file.size === 0) return EMPTY;
    if (file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
      return {
        title: 'Vídeo grande demais',
        message: 'O limite para vídeos é de 4 GB. Tente um trecho menor ou uma versão em qualidade mais baixa.',
      };
    }
    return null;
  }

  if (!(ext in AUDIO_EXTENSIONS)) return WRONG_TYPE;
  if (file.type && !file.type.startsWith('audio/') && !TOLERATED_TYPES.has(file.type)) return WRONG_TYPE;
  if (file.size === 0) return EMPTY;
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      title: 'Arquivo grande demais',
      message: 'O limite é de 50 MB. Tente uma versão em MP3, que costuma ser bem menor.',
    };
  }
  return null;
}
