/**
 * Tira a trilha de som de um vídeo MP4/MOV (iPhone, Android, WhatsApp…) sem carregar o vídeo inteiro.
 *
 * Lê só o índice do arquivo (caixa "moov") e, com ele, só os pedaços de áudio. O AAC sai como
 * um arquivo .aac (ADTS) e o MP3 sai como .mp3, que todo navegador sabe tocar e decodificar.
 * Devolve null quando o formato não é coberto aqui (MP4 fragmentado, PCM, Opus…): aí quem
 * chamou tenta o decodificador do próprio navegador.
 */

export interface ExtractedAudio {
  data: Uint8Array<ArrayBuffer>;
  ext: 'aac' | 'mp3';
  mime: 'audio/aac' | 'audio/mpeg';
}

/** O vídeo foi lido, mas não tem trilha de som. */
export class NoAudioTrackError extends Error {
  constructor() {
    super('Esse vídeo não tem som.');
    this.name = 'NoAudioTrackError';
  }
}

interface Box {
  type: string;
  start: number;
  payload: number;
  end: number;
}

const MAX_MOOV_BYTES = 256 * 1024 * 1024;

function u32(buf: Uint8Array, pos: number): number {
  return ((buf[pos] << 24) | (buf[pos + 1] << 16) | (buf[pos + 2] << 8) | buf[pos + 3]) >>> 0;
}

function u64(buf: Uint8Array, pos: number): number {
  return u32(buf, pos) * 2 ** 32 + u32(buf, pos + 4);
}

function fourcc(buf: Uint8Array, pos: number): string {
  return String.fromCharCode(buf[pos], buf[pos + 1], buf[pos + 2], buf[pos + 3]);
}

function* boxes(buf: Uint8Array, start: number, end: number): Generator<Box> {
  let pos = start;
  while (pos + 8 <= end) {
    let size = u32(buf, pos);
    const type = fourcc(buf, pos + 4);
    let header = 8;
    if (size === 1) {
      if (pos + 16 > end) return;
      size = u64(buf, pos + 8);
      header = 16;
    } else if (size === 0) {
      size = end - pos;
    }
    if (size < header || pos + size > end) return;
    yield { type, start: pos, payload: pos + header, end: pos + size };
    pos += size;
  }
}

function child(buf: Uint8Array, parent: Box, type: string): Box | null {
  for (const box of boxes(buf, parent.payload, parent.end)) if (box.type === type) return box;
  return null;
}

async function readBytes(file: Blob, start: number, end: number): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(start, end).arrayBuffer());
}

/** Percorre só os cabeçalhos das caixas do primeiro nível até achar a "moov". */
async function readMoov(file: Blob): Promise<Uint8Array | null> {
  let pos = 0;
  while (pos + 8 <= file.size) {
    const head = await readBytes(file, pos, Math.min(pos + 16, file.size));
    let size = u32(head, 0);
    const type = fourcc(head, 4);
    let header = 8;
    if (size === 1) {
      if (head.length < 16) return null;
      size = u64(head, 8);
      header = 16;
    } else if (size === 0) {
      size = file.size - pos;
    }
    if (size < header) return null;
    if (type === 'moov') {
      if (size > MAX_MOOV_BYTES || pos + size > file.size) return null;
      return readBytes(file, pos, pos + size);
    }
    pos += size;
  }
  return null;
}

type Codec = { kind: 'aac'; profile: number; freqIndex: number; channels: number } | { kind: 'mp3' };

const SAMPLE_RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];

function nearestFreqIndex(rate: number): number {
  let best = 4;
  for (let i = 0; i < SAMPLE_RATES.length; i += 1) {
    if (Math.abs(SAMPLE_RATES[i] - rate) < Math.abs(SAMPLE_RATES[best] - rate)) best = i;
  }
  return best;
}

/** Lê o AudioSpecificConfig (ISO 14496-3) e devolve o que o cabeçalho ADTS precisa. */
export function parseAudioSpecificConfig(asc: Uint8Array): { profile: number; freqIndex: number; channels: number } {
  let bit = 0;
  const read = (n: number): number => {
    let value = 0;
    for (let i = 0; i < n; i += 1) {
      const byte = asc[bit >> 3] ?? 0;
      value = value * 2 + ((byte >> (7 - (bit & 7))) & 1);
      bit += 1;
    }
    return value;
  };
  const readObjectType = () => {
    const aot = read(5);
    return aot === 31 ? 32 + read(6) : aot;
  };
  let aot = readObjectType();
  let freqIndex = read(4);
  if (freqIndex === 15) freqIndex = nearestFreqIndex(read(24));
  let channels = read(4);
  if (aot === 5 || aot === 29) {
    // HE-AAC com SBR explícito: a taxa lida acima é a do núcleo AAC, que é a que o ADTS usa.
    if (read(4) === 15) read(24);
    aot = readObjectType();
  }
  // ADTS só descreve os perfis 1 a 4; HE-AAC vira LC e o decodificador acha o SBR sozinho.
  const profile = aot >= 1 && aot <= 4 ? aot - 1 : 1;
  if (channels === 0 || channels > 7) channels = 2;
  return { profile, freqIndex: Math.min(freqIndex, 12), channels };
}

/** Lê o "esds" (descritores MPEG-4) da entrada de áudio. */
function parseEsds(buf: Uint8Array, start: number, end: number): Codec | null {
  let p = start + 4; // versão e flags
  const readDescriptor = () => {
    const tag = buf[p];
    p += 1;
    let len = 0;
    for (let i = 0; i < 4; i += 1) {
      const b = buf[p];
      p += 1;
      len = (len << 7) | (b & 0x7f);
      if (!(b & 0x80)) break;
    }
    return { tag, len, start: p };
  };
  let desc = readDescriptor();
  if (desc.tag === 0x03) {
    p += 2; // ES_ID
    const flags = buf[p];
    p += 1;
    if (flags & 0x80) p += 2;
    if (flags & 0x40) p += buf[p] + 1;
    if (flags & 0x20) p += 2;
    desc = readDescriptor();
  }
  if (desc.tag !== 0x04 || p >= end) return null;
  const objectType = buf[p];
  p += 13;
  if (objectType === 0x69 || objectType === 0x6b) return { kind: 'mp3' };
  if (![0x40, 0x66, 0x67, 0x68].includes(objectType)) return null;
  desc = readDescriptor();
  if (desc.tag !== 0x05 || desc.start + desc.len > end || desc.len < 2) return null;
  return { kind: 'aac', ...parseAudioSpecificConfig(buf.subarray(desc.start, desc.start + desc.len)) };
}

/** Descobre o codec pela primeira entrada do "stsd". No QuickTime o "esds" pode vir dentro de "wave". */
function parseStsd(buf: Uint8Array, stsd: Box): Codec | null {
  const entry = stsd.payload + 8;
  if (entry + 8 > stsd.end) return null;
  const entryEnd = Math.min(stsd.end, entry + u32(buf, entry));
  const format = fourcc(buf, entry + 4);
  if (format === '.mp3' || format === 'mp3 ' || format === 'ms\u0000U') return { kind: 'mp3' };
  if (format !== 'mp4a') return null;
  for (let i = entry + 12; i + 4 <= entryEnd; i += 1) {
    if (buf[i] === 0x65 && fourcc(buf, i) === 'esds') {
      const boxStart = i - 4;
      const size = u32(buf, boxStart);
      if (size >= 12 && boxStart + size <= entryEnd) return parseEsds(buf, i + 4, boxStart + size);
    }
  }
  return null;
}

function adtsHeader(codec: Extract<Codec, { kind: 'aac' }>, frameLength: number, out: Uint8Array, at: number) {
  const total = frameLength + 7;
  out[at] = 0xff;
  out[at + 1] = 0xf1; // MPEG-4, sem CRC
  out[at + 2] = ((codec.profile & 3) << 6) | ((codec.freqIndex & 0xf) << 2) | ((codec.channels >> 2) & 1);
  out[at + 3] = ((codec.channels & 3) << 6) | ((total >> 11) & 3);
  out[at + 4] = (total >> 3) & 0xff;
  out[at + 5] = ((total & 7) << 5) | 0x1f;
  out[at + 6] = 0xfc;
}

interface AudioTrack {
  codec: Codec;
  sizes: number[];
  chunks: { offset: number; firstSample: number; count: number }[];
}

function findAudioTrack(moov: Uint8Array): AudioTrack | 'no-audio' | null {
  const root: Box = { type: 'moov', start: 0, payload: 8, end: moov.length };
  if (u32(moov, 0) === 1) root.payload = 16;
  let sawAudio = false;
  for (const trak of boxes(moov, root.payload, root.end)) {
    if (trak.type !== 'trak') continue;
    const mdia = child(moov, trak, 'mdia');
    const hdlr = mdia && child(moov, mdia, 'hdlr');
    if (!mdia || !hdlr || fourcc(moov, hdlr.payload + 8) !== 'soun') continue;
    sawAudio = true;
    const stbl = (() => {
      const minf = child(moov, mdia, 'minf');
      return minf && child(moov, minf, 'stbl');
    })();
    if (!stbl) continue;
    const stsd = child(moov, stbl, 'stsd');
    const stsz = child(moov, stbl, 'stsz');
    const stsc = child(moov, stbl, 'stsc');
    const stco = child(moov, stbl, 'stco') ?? child(moov, stbl, 'co64');
    if (!stsd || !stsz || !stsc || !stco) continue;
    const codec = parseStsd(moov, stsd);
    if (!codec) return null;

    const fixedSize = u32(moov, stsz.payload + 4);
    const sampleCount = u32(moov, stsz.payload + 8);
    if (sampleCount === 0) return null; // MP4 fragmentado: o índice fica em outro lugar
    if (fixedSize === 0 && stsz.payload + 12 + sampleCount * 4 > stsz.end) return null;
    const sizes = new Array<number>(sampleCount);
    for (let i = 0; i < sampleCount; i += 1) sizes[i] = fixedSize || u32(moov, stsz.payload + 12 + i * 4);

    const is64 = stco.type === 'co64';
    const chunkCount = u32(moov, stco.payload + 4);
    if (stco.payload + 8 + chunkCount * (is64 ? 8 : 4) > stco.end) return null;
    const offsets = new Array<number>(chunkCount);
    for (let i = 0; i < chunkCount; i += 1) {
      const at = stco.payload + 8 + i * (is64 ? 8 : 4);
      offsets[i] = is64 ? u64(moov, at) : u32(moov, at);
    }

    const runCount = u32(moov, stsc.payload + 4);
    if (stsc.payload + 8 + runCount * 12 > stsc.end) return null;
    const chunks: AudioTrack['chunks'] = [];
    let sample = 0;
    for (let r = 0; r < runCount && sample < sampleCount; r += 1) {
      const at = stsc.payload + 8 + r * 12;
      const firstChunk = u32(moov, at);
      const perChunk = u32(moov, at + 4);
      const nextFirst = r + 1 < runCount ? u32(moov, at + 12) : chunkCount + 1;
      for (let c = firstChunk; c < nextFirst && c <= chunkCount && sample < sampleCount; c += 1) {
        const count = Math.min(perChunk, sampleCount - sample);
        chunks.push({ offset: offsets[c - 1], firstSample: sample, count });
        sample += count;
      }
    }
    if (chunks.length === 0) return null;
    return { codec, sizes, chunks };
  }
  return sawAudio ? null : 'no-audio';
}

/** Junta pedaços vizinhos (com até 64 KB de vídeo no meio) para ler o arquivo em menos vezes. */
function planReads(track: AudioTrack) {
  const reads: { start: number; end: number; chunks: AudioTrack['chunks'] }[] = [];
  for (const chunk of track.chunks) {
    let length = 0;
    for (let i = 0; i < chunk.count; i += 1) length += track.sizes[chunk.firstSample + i];
    const end = chunk.offset + length;
    const last = reads[reads.length - 1];
    if (last && chunk.offset >= last.end && chunk.offset - last.end <= 64 * 1024 && end - last.start <= 8 * 1024 * 1024) {
      last.end = end;
      last.chunks.push(chunk);
    } else {
      reads.push({ start: chunk.offset, end, chunks: [chunk] });
    }
  }
  return reads;
}

export async function extractMp4Audio(file: Blob): Promise<ExtractedAudio | null> {
  const moov = await readMoov(file);
  if (!moov) return null;
  const track = findAudioTrack(moov);
  if (track === 'no-audio') throw new NoAudioTrackError();
  if (!track) return null;

  const { codec, sizes } = track;
  const headerBytes = codec.kind === 'aac' ? 7 : 0;
  let total = 0;
  for (const size of sizes) total += size + headerBytes;
  const out = new Uint8Array(total);

  // Cada amostra vai para a posição certa da saída, então as leituras podem rodar em paralelo.
  const outOffsets = new Array<number>(sizes.length);
  let acc = 0;
  for (let i = 0; i < sizes.length; i += 1) {
    outOffsets[i] = acc;
    acc += sizes[i] + headerBytes;
  }

  const reads = planReads(track);
  for (const read of reads) {
    if (read.start < 0 || read.end > file.size) return null;
  }
  const PARALLEL = 16;
  for (let i = 0; i < reads.length; i += PARALLEL) {
    await Promise.all(
      reads.slice(i, i + PARALLEL).map(async (read) => {
        const bytes = await readBytes(file, read.start, read.end);
        for (const chunk of read.chunks) {
          let pos = chunk.offset - read.start;
          for (let s = chunk.firstSample; s < chunk.firstSample + chunk.count; s += 1) {
            const size = sizes[s];
            const at = outOffsets[s];
            if (codec.kind === 'aac') adtsHeader(codec, size, out, at);
            out.set(bytes.subarray(pos, pos + size), at + headerBytes);
            pos += size;
          }
        }
      }),
    );
  }

  return codec.kind === 'aac'
    ? { data: out, ext: 'aac', mime: 'audio/aac' }
    : { data: out, ext: 'mp3', mime: 'audio/mpeg' };
}
