import { AUDIO_EXTENSIONS, MAX_FILE_SIZE_BYTES } from '@/lib/constants';
import { fileExtension } from '@/lib/format';

export interface FileProblem {
  title: string;
  message: string;
}

/** Tipos que alguns navegadores informam para áudio mesmo não começando com "audio/". */
const TOLERATED_TYPES = new Set(['', 'application/octet-stream', 'video/webm', 'video/ogg', 'video/mp4']);

/** Valida tipo e tamanho antes de qualquer coisa. */
export function validateAudioFile(file: File): FileProblem | null {
  const ext = fileExtension(file.name);
  if (!(ext in AUDIO_EXTENSIONS)) {
    return {
      title: 'Esse arquivo não é de música',
      message: 'Envie um arquivo MP3, WAV, M4A, AAC, OGG, FLAC ou WEBM.',
    };
  }
  if (file.type && !file.type.startsWith('audio/') && !TOLERATED_TYPES.has(file.type)) {
    return {
      title: 'Esse arquivo não é de música',
      message: 'Envie um arquivo MP3, WAV, M4A, AAC, OGG, FLAC ou WEBM.',
    };
  }
  if (file.size === 0) {
    return { title: 'O arquivo está vazio', message: 'Escolha outro arquivo de música.' };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      title: 'Arquivo grande demais',
      message: 'O limite é de 50 MB. Tente uma versão em MP3, que costuma ser bem menor.',
    };
  }
  return null;
}
