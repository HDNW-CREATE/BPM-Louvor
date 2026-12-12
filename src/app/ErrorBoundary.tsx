import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCw } from 'lucide-react';
import { StateMessage } from '@/components/common/StateMessage';
import { Button } from '@/components/ui/button';

interface State {
  error: Error | null;
}

/** Arquivo de uma versão antiga do app que sumiu depois de uma atualização. */
function isStaleChunkError(error: Error): boolean {
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(
    `${error.name} ${error.message}`,
  );
}

/** Último recurso: se algo quebrar na tela, mostra uma mensagem amigável em vez de tela vazia. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('[ErrorBoundary]', error, info.componentStack);
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const stale = isStaleChunkError(error);
    return (
      <main className="flex min-h-dvh items-center justify-center px-6">
        <StateMessage
          mood={stale ? 'comemorando' : 'surpreso'}
          title={stale ? 'Tem novidade no app!' : 'Opa, algo deu errado.'}
          description={
            stale
              ? 'Saiu uma versão nova do BPM Louvor. Recarregue para continuar.'
              : 'Não foi culpa sua. Recarregue a página e tente de novo.'
          }
          action={
            <Button size="lg" onClick={() => window.location.reload()}>
              <RotateCw className="h-5 w-5" />
              Recarregar
            </Button>
          }
        />
      </main>
    );
  }
}
