import { Toaster as SonnerToaster } from 'sonner';

/** Toasts no estilo do app, no canto inferior e acima da navegação + mini-player. */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-center"
      offset={{ bottom: 'calc(var(--nav-height) + var(--mini-player-height) + 24px)' }}
      mobileOffset={{ bottom: 'calc(var(--nav-height) + var(--mini-player-height) + 20px)' }}
      gap={10}
      duration={3500}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-[min(92vw,380px)] items-center gap-3 rounded-2xl border border-line bg-surface/95 px-4 py-3 text-[15px] text-ink shadow-card backdrop-blur',
          title: 'font-semibold',
          description: 'text-sm text-ink-muted',
          icon: 'shrink-0',
          success: 'border-accent/50',
          error: 'border-danger/60',
          actionButton: 'ml-auto rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground',
        },
      }}
    />
  );
}
