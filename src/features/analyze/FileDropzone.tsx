import { useRef, useState } from 'react';
import { FileAudio, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ACCEPT_ATTRIBUTE } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface FileDropzoneProps {
  onFile: (file: File) => void;
}

/** Área grande de arrastar e soltar + botão "Escolher música ou vídeo". */
export function FileDropzone({ onFile }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files);
      }}
      className={cn(
        'relative flex flex-col items-center rounded-[28px] border-2 border-dashed px-6 py-10 text-center transition-all',
        dragging ? 'border-accent bg-accent/10 shadow-glow' : 'border-line bg-surface/50 hover:border-accent/60',
      )}
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-accent/15 text-accent-bright shadow-glow-sm">
        {dragging ? <FileAudio className="h-9 w-9" /> : <Upload className="h-9 w-9" />}
      </div>
      <h2 className="mt-5 font-serif text-2xl font-semibold text-ink">
        {dragging ? 'Pode soltar!' : 'Arraste a música ou o vídeo para cá'}
      </h2>
      <p className="mt-2 text-[15px] text-ink-muted">ou escolha um arquivo do seu aparelho</p>
      <Button size="lg" className="mt-6" onClick={() => inputRef.current?.click()}>
        <FileAudio className="h-5 w-5" />
        Escolher música ou vídeo
      </Button>
      <p className="mt-5 text-xs text-ink-muted">
        Música: MP3, WAV, M4A, AAC, OGG, FLAC ou WEBM (até 50 MB)
        <br />
        Vídeo: MP4, MOV, M4V ou 3GP. Eu uso só o som.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        className="sr-only"
        tabIndex={-1}
        aria-label="Escolher arquivo de música ou vídeo"
        data-testid="file-input"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
