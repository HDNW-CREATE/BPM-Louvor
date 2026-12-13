import { describe, expect, it } from 'vitest';
import { extractMp4Audio, NoAudioTrackError, parseAudioSpecificConfig } from './mp4Audio';
import { validateAudioFile } from './validateFile';
import { encodeWavMono, isVideoFile } from './videoAudio';

// --- Montagem de um MP4 mínimo em memória -----------------------------------------------------

function bytes(...parts: (Uint8Array | number[])[]): Uint8Array<ArrayBuffer> {
  const arrays = parts.map((p) => (p instanceof Uint8Array ? p : Uint8Array.from(p)));
  const out = new Uint8Array(arrays.reduce((n, a) => n + a.length, 0));
  let at = 0;
  for (const a of arrays) {
    out.set(a, at);
    at += a.length;
  }
  return out;
}

const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

function box(type: string, ...payload: (Uint8Array | number[])[]): Uint8Array<ArrayBuffer> {
  const body = bytes(...payload);
  return bytes(u32(body.length + 8), ascii(type), body);
}

const fullBox = (type: string, ...payload: (Uint8Array | number[])[]) => box(type, [0, 0, 0, 0], ...payload);

function hdlr(handler: string) {
  return fullBox('hdlr', u32(0), ascii(handler), new Array(12).fill(0), [0]);
}

/** AAC LC, 44,1 kHz, estéreo. */
const ASC_LC_44K_STEREO = [0x12, 0x10];

function esds(asc: number[]) {
  const decSpecific = [0x05, asc.length, ...asc];
  const decConfig = [0x04, 13 + decSpecific.length, 0x40, 0x15, 0, 0, 0, ...u32(0), ...u32(0), ...decSpecific];
  const esDescr = [0x03, 3 + decConfig.length, 0, 1, 0, ...decConfig];
  return fullBox('esds', esDescr);
}

function mp4aEntry() {
  const fields = [0, 0, 0, 0, 0, 0, 0, 1, ...new Array(8).fill(0), 0, 2, 0, 16, 0, 0, 0, 0, ...u32(44100 << 16)];
  return box('mp4a', fields, esds(ASC_LC_44K_STEREO));
}

/**
 * ftyp | mdat [amostras 0 e 1 | 10 bytes de "vídeo" | amostra 2] | moov no fim, como no iPhone.
 */
function buildMp4({ withAudio = true } = {}) {
  const samples = [Uint8Array.from([1, 2, 3, 4, 5]), Uint8Array.from([6, 7, 8]), Uint8Array.from([9, 10, 11, 12])];
  const videoJunk = new Uint8Array(10).fill(0xee);
  const ftyp = box('ftyp', ascii('qt  '), u32(0), ascii('qt  '));
  const mdat = box('mdat', samples[0], samples[1], videoJunk, samples[2]);
  const chunk1 = ftyp.length + 8;
  const chunk2 = chunk1 + samples[0].length + samples[1].length + videoJunk.length;

  const videoTrak = box('trak', box('mdia', hdlr('vide'), box('minf', box('stbl'))));
  const audioTrak = box(
    'trak',
    box(
      'mdia',
      hdlr('soun'),
      box(
        'minf',
        box(
          'stbl',
          fullBox('stsd', u32(1), mp4aEntry()),
          fullBox('stsz', u32(0), u32(3), ...samples.map((s) => u32(s.length))),
          fullBox('stsc', u32(2), u32(1), u32(2), u32(1), u32(2), u32(1), u32(1)),
          fullBox('stco', u32(2), u32(chunk1), u32(chunk2)),
        ),
      ),
    ),
  );
  const moov = withAudio ? box('moov', videoTrak, audioTrak) : box('moov', videoTrak);
  return { file: new Blob([bytes(ftyp, mdat, moov)]), samples };
}

// --- Testes ------------------------------------------------------------------------------------

describe('extractMp4Audio', () => {
  it('tira só as amostras de áudio, pulando o vídeo, e monta quadros ADTS', async () => {
    const { file, samples } = buildMp4();
    const result = await extractMp4Audio(file);
    expect(result?.ext).toBe('aac');
    expect(result?.mime).toBe('audio/aac');
    const data = result!.data;
    expect(data.length).toBe(samples.reduce((n, s) => n + s.length + 7, 0));

    let at = 0;
    for (const sample of samples) {
      expect(data[at]).toBe(0xff);
      expect(data[at + 1]).toBe(0xf1);
      // perfil LC (1), 44,1 kHz (índice 4), 2 canais
      expect(data[at + 2]).toBe((1 << 6) | (4 << 2));
      expect(data[at + 3] >> 6).toBe(2);
      const frameLength = ((data[at + 3] & 3) << 11) | (data[at + 4] << 3) | (data[at + 5] >> 5);
      expect(frameLength).toBe(sample.length + 7);
      expect(Array.from(data.subarray(at + 7, at + 7 + sample.length))).toEqual(Array.from(sample));
      at += sample.length + 7;
    }
  });

  it('avisa quando o vídeo não tem trilha de som', async () => {
    const { file } = buildMp4({ withAudio: false });
    await expect(extractMp4Audio(file)).rejects.toBeInstanceOf(NoAudioTrackError);
  });

  it('devolve null quando não é MP4 (o navegador tenta depois)', async () => {
    expect(await extractMp4Audio(new Blob([new Uint8Array(64)]))).toBeNull();
  });
});

describe('parseAudioSpecificConfig', () => {
  it('lê AAC LC', () => {
    expect(parseAudioSpecificConfig(Uint8Array.from(ASC_LC_44K_STEREO))).toEqual({ profile: 1, freqIndex: 4, channels: 2 });
  });

  it('usa o núcleo AAC do HE-AAC com SBR explícito', () => {
    // AOT 5, 24 kHz (6), 2 canais, extensão 48 kHz (3), AOT do núcleo 2
    const bits = '00101' + '0110' + '0010' + '0011' + '00010';
    const padded = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
    const asc = Uint8Array.from(padded.match(/.{8}/g)!.map((b) => Number.parseInt(b, 2)));
    expect(parseAudioSpecificConfig(asc)).toEqual({ profile: 1, freqIndex: 6, channels: 2 });
  });
});

describe('encodeWavMono', () => {
  it('gera um WAV PCM 16 bits com cabeçalho correto', () => {
    const wav = new DataView(encodeWavMono(Float32Array.from([0, 1, -1, 0.5]), 32000));
    const text = (at: number) => String.fromCharCode(...Array.from({ length: 4 }, (_, i) => wav.getUint8(at + i)));
    expect(text(0)).toBe('RIFF');
    expect(text(8)).toBe('WAVE');
    expect(wav.getUint32(24, true)).toBe(32000);
    expect(wav.getUint32(40, true)).toBe(8);
    expect(wav.getInt16(46, true)).toBe(0x7fff);
    expect(wav.getInt16(48, true)).toBe(-0x8000);
  });
});

describe('vídeos na escolha de arquivo', () => {
  const file = (name: string, type: string, size = 1000) =>
    ({ name, type, size }) as unknown as File;

  it('reconhece vídeos do celular', () => {
    expect(isVideoFile(file('IMG_1234.MOV', 'video/quicktime'))).toBe(true);
    expect(isVideoFile(file('louvor.mp4', 'video/mp4'))).toBe(true);
    expect(isVideoFile(file('louvor.mp3', 'audio/mpeg'))).toBe(false);
    expect(isVideoFile(file('louvor.webm', 'video/webm'))).toBe(false);
  });

  it('aceita vídeos maiores que o limite de áudio', () => {
    expect(validateAudioFile(file('IMG_1234.MOV', 'video/quicktime', 900 * 1024 * 1024))).toBeNull();
    expect(validateAudioFile(file('musica.mp3', 'audio/mpeg', 900 * 1024 * 1024))?.title).toBe('Arquivo grande demais');
    expect(validateAudioFile(file('foto.jpg', 'image/jpeg'))?.title).toBe('Esse arquivo não é de música nem de vídeo');
  });
});
