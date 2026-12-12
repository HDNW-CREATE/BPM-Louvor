import { formatBpm } from './format';

/** "Título – Artista: 128 BPM" */
export function shareTextFor(song: { title: string; artist: string | null; bpm: number }): string {
  const name = song.artist ? `${song.title} – ${song.artist}` : song.title;
  return `${name}: ${formatBpm(song.bpm)} BPM`;
}

/** Copia texto para a área de transferência (com plano B para navegadores antigos). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  }
}
