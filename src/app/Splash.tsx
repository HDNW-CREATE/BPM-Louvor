import { Mascot } from '@/components/mascot/Mascot';

export function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg px-6" role="status" aria-live="polite">
      <div className="relative flex items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute h-56 w-56 animate-glow-pulse rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(200,137,77,0.45) 0%, rgba(200,137,77,0) 70%)' }}
        />
        <Mascot mood="principal" size={168} eager />
      </div>
      <h1 className="mt-6 font-serif text-4xl font-semibold text-ink">
        BPM <span className="italic text-accent">Louvor</span>
      </h1>
      <p className="mt-2 text-sm text-ink-muted">Preparando seu louvor…</p>
    </div>
  );
}
