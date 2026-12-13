import { useEffect, useState } from 'react';
import { ListMusic, Minus, Pause, Play, Plus } from 'lucide-react';
import { HighlightTitle } from '@/components/common/HighlightTitle';
import { TapTempoPanel } from '@/components/common/TapTempoPanel';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Slider } from '@/components/ui/slider';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useHoldRepeat } from '@/hooks/useHoldRepeat';
import { Metronome, METRONOME_MAX_BPM, METRONOME_MIN_BPM } from '@/lib/audio/metronome';
import { beatsPerBar, isCompound, TIME_SIGNATURES, type TimeSignature } from '@/lib/constants';
import { safeStorage, STORAGE_KEYS } from '@/lib/storage';
import { notify } from '@/lib/notify';
import { clamp, cn } from '@/lib/utils';
import { VolumeControls } from '@/components/player/VolumeControls';
import { usePlayer } from '@/features/player/PlayerProvider';
import { SongPickerDialog } from './SongPickerDialog';

interface SavedSettings {
  bpm: number;
  timeSignature: TimeSignature;
}

function loadSettings(): SavedSettings {
  try {
    const raw = safeStorage.get(STORAGE_KEYS.metronome);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedSettings>;
      const ts = (TIME_SIGNATURES as readonly string[]).includes(parsed.timeSignature ?? '')
        ? (parsed.timeSignature as TimeSignature)
        : '4/4';
      return { bpm: clamp(Number(parsed.bpm) || 120, METRONOME_MIN_BPM, METRONOME_MAX_BPM), timeSignature: ts };
    }
  } catch {
    // configuração corrompida: usa o padrão
  }
  return { bpm: 120, timeSignature: '4/4' };
}

export function MetronomePage() {
  const [initial] = useState(loadSettings);
  const [bpm, setBpmState] = useState(initial.bpm);
  const [timeSignature, setTimeSignature] = useState<TimeSignature>(initial.timeSignature);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [tapOpen, setTapOpen] = useState(false);
  const [songName, setSongName] = useState<string | null>(null);
  const [metronome] = useState(() => new Metronome({ bpm: initial.bpm, beatsPerBar: beatsPerBar(initial.timeSignature) }));
  const { isPlaying: songPlaying, pause: pauseSong } = usePlayer();
  const bars = beatsPerBar(timeSignature);

  const setBpm = (value: number) => setBpmState(clamp(Math.round(value), METRONOME_MIN_BPM, METRONOME_MAX_BPM));

  useEffect(() => {
    metronome.onBeat = setBeat;
    return () => metronome.dispose();
  }, [metronome]);

  useEffect(() => {
    metronome.bpm = bpm;
  }, [metronome, bpm]);

  useEffect(() => {
    metronome.beatsPerBar = bars;
  }, [metronome, bars]);

  useEffect(() => {
    safeStorage.set(STORAGE_KEYS.metronome, JSON.stringify({ bpm, timeSignature }));
  }, [bpm, timeSignature]);

  const toggle = async () => {
    if (metronome.running) {
      metronome.stop();
      setRunning(false);
      setBeat(-1);
      return;
    }
    if (songPlaying) pauseSong();
    try {
      await metronome.start();
      setRunning(true);
    } catch {
      notify.error('Não consegui ligar o som do metrônomo neste navegador.');
    }
  };

  const minus = useHoldRepeat(() => setBpmState((b) => clamp(b - 1, METRONOME_MIN_BPM, METRONOME_MAX_BPM)));
  const plus = useHoldRepeat(() => setBpmState((b) => clamp(b + 1, METRONOME_MIN_BPM, METRONOME_MAX_BPM)));

  return (
    <div className="mx-auto max-w-xl">
      <header>
        <HighlightTitle highlight="Metrônomo" />
        <p className="mt-2 text-[15px] text-ink-muted">Estável e preciso, direto no seu aparelho.</p>
      </header>

      <section className="mt-6 rounded-[28px] border border-line bg-card-feature p-5 shadow-card sm:p-8" aria-label="Controles do metrônomo">
        {songName && <p className="text-center text-sm text-accent-bright">Usando o BPM de “{songName}”</p>}

        <div className="mt-2 flex items-center justify-between gap-3">
          <button
            type="button"
            aria-label="Diminuir BPM (segure para acelerar)"
            className="flex h-16 w-16 shrink-0 touch-none select-none items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:bg-surface-2 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            {...minus}
          >
            <Minus className="h-7 w-7" />
          </button>
          <div className="text-center">
            <p className="tabular text-glow font-serif text-[84px] font-semibold leading-none text-ink sm:text-[96px]" aria-live="polite">
              {bpm}
            </p>
            <p className="mt-1 text-sm font-bold tracking-[0.3em] text-ink-muted">BPM</p>
          </div>
          <button
            type="button"
            aria-label="Aumentar BPM (segure para acelerar)"
            className="flex h-16 w-16 shrink-0 touch-none select-none items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:bg-surface-2 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            {...plus}
          >
            <Plus className="h-7 w-7" />
          </button>
        </div>

        <Slider
          className="mt-6"
          min={METRONOME_MIN_BPM}
          max={METRONOME_MAX_BPM}
          step={1}
          value={[bpm]}
          onValueChange={(v) => setBpm(v[0])}
          thumbLabels={['BPM']}
        />
        <div className="flex justify-between text-xs text-ink-muted">
          <span>{METRONOME_MIN_BPM}</span>
          <span>{METRONOME_MAX_BPM}</span>
        </div>

        <div className={cn('mt-8 flex justify-center', bars > 7 ? 'gap-2' : 'gap-3')} aria-label={`Tempo ${beat + 1} de ${bars}`} role="img">
          {Array.from({ length: bars }, (_, i) => (
            <span
              key={i}
              className={cn(
                'rounded-full transition-all duration-75',
                i === 0 ? 'h-5 w-5' : bars > 7 ? 'h-3 w-3 self-center' : 'h-4 w-4 self-center',
                running && beat === i
                  ? 'bg-accent-bright shadow-[0_0_18px_rgba(227,174,114,0.9)]'
                  : i === 0
                    ? 'border-2 border-accent/60 bg-transparent'
                    : 'bg-surface-2',
              )}
            />
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => void toggle()}
            aria-label={running ? 'Parar metrônomo' : 'Tocar metrônomo'}
            className="relative flex h-24 w-24 items-center justify-center rounded-full bg-accent-gradient text-bg shadow-glow-lg transition-transform hover:scale-[1.03] active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-bright/60"
          >
            <span
              aria-hidden="true"
              className={cn('absolute -inset-2 rounded-full border-2 border-accent-bright/50', running && 'motion-safe:animate-glow-pulse')}
            />
            {running ? <Pause className="h-10 w-10" fill="currentColor" /> : <Play className="ml-1 h-10 w-10" fill="currentColor" />}
          </button>
        </div>
        <VolumeControls clickOnly className="mt-8" />
      </section>

      <section className="mt-6" aria-labelledby="compasso-titulo">
        <h2 id="compasso-titulo" className="font-sans text-sm font-bold uppercase tracking-wider text-ink-muted">
          Compasso
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Compasso">
          {TIME_SIGNATURES.map((ts) => (
            <Chip key={ts} active={timeSignature === ts} onClick={() => setTimeSignature(ts)}>
              {ts}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-muted">O primeiro tempo de cada compasso soa mais agudo.</p>
        {isCompound(timeSignature) && (
          <p className="mt-1 text-xs text-ink-muted">
            Em {timeSignature}, o BPM conta cada uma das {bars} batidas. Se o seu BPM é o da batida forte, use o triplo.
          </p>
        )}
      </section>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button variant="secondary" size="lg" onClick={() => setTapOpen(true)}>
          Tap tempo
        </Button>
        <Button variant="secondary" size="lg" onClick={() => setPickerOpen(true)}>
          <ListMusic className="h-5 w-5" />
          Usar BPM de uma música
        </Button>
      </div>

      <Dialog open={tapOpen} onOpenChange={setTapOpen}>
        <DialogContent>
          <DialogHeader className="items-center pr-0 text-center">
            <DialogTitle>Tap tempo</DialogTitle>
            <DialogDescription>Toque no ritmo e use o BPM no metrônomo.</DialogDescription>
          </DialogHeader>
          <TapTempoPanel
            keyboard
            onUse={(value) => {
              setBpm(value);
              setSongName(null);
              setTapOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <SongPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPick={(song) => {
          setBpm(song.bpm);
          setSongName(song.title);
          const ts = (TIME_SIGNATURES as readonly string[]).includes(song.time_signature)
            ? (song.time_signature as TimeSignature)
            : '4/4';
          setTimeSignature(ts);
        }}
      />
    </div>
  );
}
