import { cn } from '@/lib/utils';

/**
 * Link exigido pelo GetSongBPM para liberar a API gratuita.
 * Precisa continuar visível na tela de login (sem conta), senão a chave pode ser suspensa.
 */
export function GetSongBpmLink({ className }: { className?: string }) {
  return (
    <p className={cn('text-center text-xs text-ink-muted', className)}>
      Pesquise o BPM de músicas em{' '}
      <a
        href="https://getsongbpm.com"
        target="_blank"
        rel="noopener"
        className="inline-flex min-h-11 items-center rounded font-semibold text-accent-bright underline underline-offset-2 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        GetSongBPM.com
      </a>
    </p>
  );
}
