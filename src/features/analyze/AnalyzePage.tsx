import { Link } from 'react-router-dom';
import { AudioWaveform, BookOpen } from 'lucide-react';
import { HighlightTitle } from '@/components/common/HighlightTitle';
import { StateMessage } from '@/components/common/StateMessage';
import { Button } from '@/components/ui/button';
import { Mascot } from '@/components/mascot/Mascot';
import { FileDropzone } from './FileDropzone';
import { AnalyzingView } from './AnalyzingView';
import { ResultView } from './ResultView';
import { useBpmAnalysis } from './useBpmAnalysis';

export function AnalyzePage() {
  const { state, start, reset } = useBpmAnalysis();

  return (
    <div>
      <header className="mb-6">
        <HighlightTitle before="Descubra o" highlight="BPM" />
        <p className="mt-2 text-[15px] text-ink-muted">
          {state.phase === 'result'
            ? 'Confira o andamento, ajuste se precisar e salve na sua biblioteca.'
            : 'Envie a música ou um vídeo e eu calculo o andamento aqui mesmo, no seu aparelho.'}
        </p>
      </header>

      {state.phase === 'select' && (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <FileDropzone onFile={(file) => void start(file)} />
          <div className="flex flex-col items-center gap-4 rounded-[28px] border border-line bg-card-feature p-6 text-center">
            <Mascot mood="acenando" size={130} float message="Que louvor vamos analisar hoje?" messageSide="bottom" />
            <Button asChild variant="link">
              <Link to="/como-funciona">
                <BookOpen className="h-4 w-4" />
                Como o BPM é calculado?
              </Link>
            </Button>
          </div>
        </div>
      )}

      {state.phase === 'analyzing' && (
        <AnalyzingView
          fileName={state.file.name}
          fileSize={state.file.size}
          progress={state.progress}
          extractingVideo={state.extractingVideo}
          onCancel={reset}
        />
      )}

      {state.phase === 'error' && (
        <StateMessage
          mood="surpreso"
          title={state.problem.title}
          description={state.problem.message}
          action={
            <Button onClick={reset}>
              <AudioWaveform className="h-5 w-5" />
              Escolher outra música
            </Button>
          }
        />
      )}

      {state.phase === 'result' && (
        <ResultView key={state.file.name + state.file.size} file={state.file} analysis={state.analysis} onAnalyzeAnother={reset} />
      )}
    </div>
  );
}
