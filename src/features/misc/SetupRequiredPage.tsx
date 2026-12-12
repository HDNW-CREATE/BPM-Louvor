import { StateMessage } from '@/components/common/StateMessage';

/** Mostrado quando o .env ainda não tem as chaves do Supabase. */
export function SetupRequiredPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-5">
      <div className="max-w-lg">
        <StateMessage
          mood="lendo-biblia"
          size={170}
          title="Falta conectar o Supabase"
          description={
            <>
              Crie o arquivo <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">.env</code> na raiz do projeto
              (copie o <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">.env.example</code>) e preencha{' '}
              <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">VITE_SUPABASE_URL</code> e{' '}
              <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">VITE_SUPABASE_ANON_KEY</code>. Depois é só
              reiniciar o app. O passo a passo está no README.
            </>
          }
        />
      </div>
    </div>
  );
}
