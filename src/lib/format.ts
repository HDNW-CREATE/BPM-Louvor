/** Formata segundos como m:ss (ou h:mm:ss para áudios longos). */
export function formatDuration(totalSeconds: number | null | undefined): string {
  if (totalSeconds == null || !Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const seconds = Math.floor(totalSeconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const ss = String(s).padStart(2, '0');
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${ss}`;
  return `${m}:${ss}`;
}

/** Formata bytes em KB/MB legíveis, no padrão brasileiro (vírgula decimal). */
export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} KB`;
  const mb = kb / 1024;
  return `${mb.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}

/** "louvor_de-adoracao.mp3" -> "louvor de adoracao" */
export function titleFromFileName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^./\\]+$/, '');
  return withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
}

export function fileExtension(fileName: string): string {
  const match = /\.([^./\\]+)$/.exec(fileName);
  return match ? match[1].toLowerCase() : '';
}

/** Primeiro nome para a saudação ("Henrique Souza" -> "Henrique"). */
export function firstName(fullName: string | null | undefined): string {
  const name = (fullName ?? '').trim().split(/\s+/)[0] ?? '';
  return name;
}

const SKIP_WORDS = new Set([
  'a', 'o', 'as', 'os', 'ao', 'aos', 'à', 'às', 'de', 'da', 'do', 'das', 'dos', 'e', 'é', 'em', 'no', 'na',
  'nos', 'nas', 'um', 'uma', 'pra', 'the', 'of',
]);

/** Iniciais para a capa gerada ("Grande é o Senhor" -> "GS"). */
export function initialsFromTitle(title: string): string {
  const words = title
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const meaningful = words.filter((w) => !SKIP_WORDS.has(w.toLowerCase()));
  // Com menos de duas palavras "fortes" (ex.: "Ao Único"), usa o título como está.
  const source = meaningful.length >= 2 ? meaningful : words;
  const letters = source
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? '')
    .join('');
  return letters.toLocaleUpperCase('pt-BR') || '♪';
}

export function formatBpm(bpm: number): string {
  return String(Math.round(bpm));
}

export function formatDecimal(value: number, digits = 1): string {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
