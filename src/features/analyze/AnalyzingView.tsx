import { motion } from 'framer-motion';
import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/button';
import { formatFileSize } from '@/lib/format';

interface AnalyzingViewProps {
  fileName: string;
  fileSize: number;
  progress: number;
  /** Ainda tirando o som de um vídeo */
  extractingVideo?: boolean;
  onCancel: () => void;
}

function phraseFor(progress: number, extractingVideo: boolean): string {
  if (extractingVideo) return 'Tirando o som do vídeo…';
  if (progress < 0.4) return 'Escutando as batidas…';
  if (progress < 0.75) return 'Contando o andamento…';
  return 'Quase lá…';
}

export function AnalyzingView({ fileName, fileSize, progress, extractingVideo = false, onCancel }: AnalyzingViewProps) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const phrase = phraseFor(progress, extractingVideo);
  return (
    <div className="flex flex-col items-center py-6 text-center" aria-live="polite">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 animate-glow-pulse rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(200,137,77,0.35) 0%, transparent 70%)' }}
        />
        <Mascot mood="pensativo" size={190} float eager />
      </div>
      <motion.h2
        key={phrase}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-6 font-serif text-3xl font-semibold text-ink"
      >
        {phrase}
      </motion.h2>
      <p className="mt-2 max-w-xs truncate text-sm text-ink-muted" title={fileName}>
        {fileName} · {formatFileSize(fileSize)}
      </p>
      <div
        className="mt-7 h-3 w-full max-w-sm overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Progresso da análise"
      >
        <div
          className="h-full rounded-full bg-accent-gradient shadow-glow-sm transition-[width] duration-300 ease-out"
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </div>
      <p className="tabular mt-2 text-sm font-semibold text-accent-bright">{pct}%</p>
      <p className="mt-4 max-w-sm text-xs text-ink-muted">
        Tudo acontece aqui no seu aparelho: nada é enviado enquanto eu analiso.
      </p>
      <Button variant="ghost" className="mt-4" onClick={onCancel}>
        Cancelar
      </Button>
    </div>
  );
}
