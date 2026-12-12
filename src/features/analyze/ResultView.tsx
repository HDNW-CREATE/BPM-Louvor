import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Divide, Headphones, Loader2, Pause, Pencil, RotateCcw, Save, X as XIcon } from 'lucide-react';
import { Mascot } from '@/components/mascot/Mascot';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TapTempoPanel } from '@/components/common/TapTempoPanel';
import { SongInfoFields } from '@/features/song-form/SongInfoFields';
import { emptySongInfo, songInfoSchema, type SongInfoValues } from '@/features/song-form/schema';
import { useAuth } from '@/features/auth/AuthProvider';
import { usePlayer } from '@/features/player/PlayerProvider';
import { effectiveTempo } from '@/lib/audio/beatMarkers';
import { isHighConfidence } from '@/lib/audio/bpmConfidence';
import type { BpmAnalysis } from '@/lib/audio/bpm';
import { beatsPerBar, MAX_BPM, MIN_BPM } from '@/lib/constants';
import { formatBpm, formatDuration, titleFromFileName } from '@/lib/format';
import { songKeys, uploadAndCreateSong } from '@/lib/songs';
import { notify } from '@/lib/notify';
import { friendlyError } from '@/lib/errors';
import { clamp, cn } from '@/lib/utils';
import type { BpmSource } from '@/types/song';
import { BpmDisplay } from './BpmDisplay';

const SOURCE_LABEL: Record<BpmSource, string> = {
  auto: 'Detectado automaticamente',
  tap: 'Definido no toque',
  manual: 'Ajustado por você',
};

interface ResultViewProps {
  file: File;
  analysis: BpmAnalysis;
  onAnalyzeAnother: () => void;
}

export function ResultView({ file, analysis, onAnalyzeAnother }: ResultViewProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const player = usePlayer();
  const { loadTrack, updateTrack, setClickEnabled, pause, stop } = player;

  const [bpm, setBpmValue] = useState(analysis.bpm);
  const [source, setSource] = useState<BpmSource>('auto');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(analysis.bpm));
  const [draftError, setDraftError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const high = isHighConfidence(analysis.confidence) && source === 'auto';
  const [showTap, setShowTap] = useState(!isHighConfidence(analysis.confidence));

  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const previewActive = player.track?.key === 'preview';
  const previewPlaying = previewActive && player.isPlaying;
  const previewRef = useRef(previewActive);

  const tempo = effectiveTempo(bpm, analysis.bpmDetected);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SongInfoValues>({
    resolver: zodResolver(songInfoSchema),
    defaultValues: emptySongInfo(titleFromFileName(file.name)),
  });
  const timeSignature = watch('timeSignature');

  // URL local do arquivo para ouvir antes de salvar (liberada ao sair da tela)
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Para a prévia ao sair da tela
  useEffect(() => {
    previewRef.current = previewActive;
  }, [previewActive]);
  useEffect(
    () => () => {
      if (previewRef.current) stop();
    },
    [stop],
  );

  // Mantém o clique da prévia no BPM atual
  useEffect(() => {
    if (previewActive) updateTrack({ tempo, bpm, timeSignature });
  }, [previewActive, tempo, bpm, timeSignature, updateTrack]);

  const setBpm = (value: number, nextSource: BpmSource) => {
    const v = Math.round(clamp(value, MIN_BPM, MAX_BPM) * 10) / 10;
    setBpmValue(v);
    setSource(nextSource);
    setDraft(String(Math.round(v)));
    setDraftError(null);
  };

  const applyDraft = () => {
    const n = Number(draft.replace(',', '.'));
    if (!Number.isFinite(n) || n < MIN_BPM || n > MAX_BPM) {
      setDraftError(`Use um valor entre ${MIN_BPM} e ${MAX_BPM}.`);
      return;
    }
    setBpm(n, 'manual');
    setEditing(false);
  };

  const togglePreview = async () => {
    if (previewPlaying) {
      pause();
      return;
    }
    if (!objectUrl) return;
    setClickEnabled(true);
    await loadTrack(
      {
        key: 'preview',
        songId: null,
        title: watch('title') || titleFromFileName(file.name),
        artist: watch('artist') || null,
        src: objectUrl,
        filePath: null,
        tempo,
        bpm,
        beatOffset: analysis.offset,
        timeSignature,
      },
      { autoplay: true },
    );
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!user) return;
    setSaving(true);
    try {
      const song = await uploadAndCreateSong({
        file,
        userId: user.id,
        data: {
          title: values.title,
          artist: values.artist || null,
          musical_key: values.musicalKey || null,
          time_signature: values.timeSignature,
          tags: values.tags,
          notes: values.notes || null,
          bpm: Math.round(bpm),
          bpm_detected: analysis.bpmDetected,
          bpm_confidence: analysis.confidence,
          bpm_source: source,
          beat_offset_seconds: analysis.offset,
          duration_seconds: analysis.duration,
        },
      });
      if (player.track?.key === 'preview') stop();
      await queryClient.invalidateQueries({ queryKey: songKeys.all });
      notify.success('Louvor salvo!', { mood: 'comemorando', description: `${song.title} · ${formatBpm(song.bpm)} BPM` });
      navigate(`/musica/${song.id}`, { replace: true });
    } catch (error) {
      notify.error(friendlyError(error, 'Não consegui salvar. Confira sua conexão e tente de novo.'));
      setSaving(false);
    }
  });

  let suggestion: string | null = null;
  if (source === 'auto') {
    if (analysis.suggestion === 'double') {
      suggestion = `Alguns trechos soaram no dobro (${formatBpm(analysis.bpm * 2)}). Se for o caso, toque em ×2.`;
    } else if (analysis.suggestion === 'half') {
      suggestion = `Alguns trechos soaram na metade (${formatBpm(analysis.bpm / 2)}). Se for o caso, toque em ÷2.`;
    } else if (analysis.octaveHint === 'double') {
      suggestion = `Se o louvor soar mais animado, pode ser ${formatBpm(analysis.bpm * 2)} BPM: toque em ×2.`;
    } else if (analysis.octaveHint === 'half') {
      suggestion = `Se o louvor soar mais calmo, pode ser ${formatBpm(analysis.bpm / 2)} BPM: toque em ÷2.`;
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-8">
      <section aria-labelledby="resultado-titulo" className="rounded-[28px] border border-line bg-card-feature p-5 shadow-card sm:p-7">
        <h2 id="resultado-titulo" className="sr-only">
          Resultado da análise
        </h2>
        <div className="flex justify-center">
          {high ? (
            <Mascot mood="comemorando" size={130} message="Achei! 🎉" />
          ) : (
            <Mascot mood="pensativo" size={130} message="Hmm… confere comigo? Toque no ritmo pra confirmar." />
          )}
        </div>

        <div className="mt-6">
          <BpmDisplay bpm={bpm} highConfidence={high} sourceLabel={SOURCE_LABEL[source]} />
        </div>

        <p className="mt-3 text-center text-xs text-ink-muted">
          Duração {formatDuration(analysis.duration)} · Detectado {analysis.bpmDetected.toLocaleString('pt-BR')} BPM
        </p>
        {suggestion && <p className="mx-auto mt-3 max-w-sm text-center text-sm text-accent-bright">{suggestion}</p>}

        <div className="mt-6 grid grid-cols-3 gap-2">
          <Button variant="secondary" onClick={() => setBpm(bpm / 2, 'manual')} aria-label="Dividir BPM por 2" disabled={bpm / 2 < MIN_BPM}>
            <Divide className="h-4 w-4" />2
          </Button>
          <Button variant="secondary" onClick={() => setBpm(bpm * 2, 'manual')} aria-label="Multiplicar BPM por 2" disabled={bpm * 2 > MAX_BPM}>
            <XIcon className="h-4 w-4" />2
          </Button>
          <Button variant="secondary" onClick={() => setEditing((v) => !v)} aria-expanded={editing} aria-controls="editar-bpm-manual">
            <Pencil className="h-4 w-4" />
            Editar
          </Button>
        </div>

        {editing && (
          <form
            id="editar-bpm-manual"
            className="mt-3 flex items-start gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              applyDraft();
            }}
          >
            <div className="flex-1">
              <label htmlFor="bpm-manual" className="sr-only">
                BPM manual
              </label>
              <Input
                id="bpm-manual"
                type="number"
                inputMode="numeric"
                min={MIN_BPM}
                max={MAX_BPM}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                aria-invalid={Boolean(draftError)}
                aria-describedby={draftError ? 'bpm-manual-erro' : undefined}
              />
              {draftError && (
                <p id="bpm-manual-erro" role="alert" className="mt-1.5 text-sm text-danger">
                  {draftError}
                </p>
              )}
            </div>
            <Button type="submit">Aplicar</Button>
          </form>
        )}

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Button size="lg" onClick={() => void togglePreview()} className="w-full">
            {previewPlaying ? <Pause className="h-5 w-5" fill="currentColor" /> : <Headphones className="h-5 w-5" />}
            {previewPlaying ? 'Pausar' : 'Ouvir com clique'}
          </Button>
          <Button
            size="lg"
            variant={player.clickEnabled ? 'secondary' : 'outline'}
            className="w-full"
            aria-pressed={player.clickEnabled}
            onClick={() => setClickEnabled(!player.clickEnabled)}
          >
            Clique {player.clickEnabled ? 'ligado' : 'desligado'}
          </Button>
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <button
            type="button"
            onClick={() => setShowTap((v) => !v)}
            aria-expanded={showTap}
            className="flex min-h-11 w-full items-center justify-between rounded-xl text-left font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Tap tempo — toque no ritmo
            <span className={cn('text-accent transition-transform', showTap && 'rotate-45')} aria-hidden="true">
              +
            </span>
          </button>
          {showTap && (
            <TapTempoPanel
              className="mt-4"
              keyboard
              onUse={(value) => {
                setBpm(value, 'tap');
                notify.success(`BPM ajustado para ${formatBpm(value)}`, { mood: 'comemorando' });
              }}
            />
          )}
        </div>
      </section>

      <section aria-labelledby="form-titulo" className="rounded-[28px] border border-line bg-surface/70 p-5 shadow-card sm:p-7">
        <h2 id="form-titulo" className="font-serif text-2xl font-semibold text-ink">
          Salvar na <span className="italic text-accent">biblioteca</span>
        </h2>
        <p className="mt-1 text-sm text-ink-muted">Confira as informações do louvor antes de salvar.</p>
        <form onSubmit={onSubmit} noValidate className="mt-5">
          <SongInfoFields idPrefix="analisar" register={register} control={control} errors={errors} />
          {saving && (
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-line bg-bg-elevated p-3" role="status">
              <Mascot mood="orando" size={56} />
              <p className="text-sm text-ink-muted">Salvando seu louvor… isso leva só uns instantes.</p>
            </div>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
            <Button type="submit" size="lg" className="sm:flex-1" disabled={saving}>
              {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              Salvar na biblioteca
            </Button>
            <Button variant="ghost" size="lg" onClick={onAnalyzeAnother} disabled={saving}>
              <RotateCcw className="h-4 w-4" />
              Analisar outra
            </Button>
          </div>
          <p className="mt-3 text-center text-xs text-ink-muted">
            Compasso {timeSignature} · {beatsPerBar(timeSignature)} tempos por compasso
          </p>
        </form>
      </section>
    </div>
  );
}
