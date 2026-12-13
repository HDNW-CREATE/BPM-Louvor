import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Hand, Heart, Pencil, Share2, Timer } from 'lucide-react';
import { Vinyl } from '@/components/player/Vinyl';
import { Waveform } from '@/components/player/Waveform';
import { PlayerControls } from '@/components/player/PlayerControls';
import { SongMenu } from '@/components/song/SongMenu';
import { EditSongDialog } from '@/components/song/EditSongDialog';
import { StateMessage } from '@/components/common/StateMessage';
import { TapTempoPanel } from '@/components/common/TapTempoPanel';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { VolumeControls } from '@/components/player/VolumeControls';
import { usePlayer, usePlayerTime } from '@/features/player/PlayerProvider';
import { findSongInCache, useToggleFavorite, useUpdateSong } from '@/features/library/useSongMutations';
import { createSignedSongUrl, fetchAdjacentSongs, fetchSong, songKeys } from '@/lib/songs';
import { effectiveTempo } from '@/lib/audio/beatMarkers';
import { beatsPerBar, keyLabel } from '@/lib/constants';
import { formatBpm, formatDuration } from '@/lib/format';
import { friendlyError } from '@/lib/errors';
import { notify } from '@/lib/notify';
import { copyText, shareTextFor } from '@/lib/share';
import { cn } from '@/lib/utils';
import type { Song } from '@/types/song';

function ActionButton({
  icon: Icon,
  label,
  onClick,
  active,
}: {
  icon: typeof Timer;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
        active ? 'bg-accent/15 text-accent-bright' : 'text-ink-muted hover:bg-surface hover:text-ink',
      )}
    >
      <Icon className={cn('h-6 w-6', active && 'drop-shadow-[0_0_8px_rgba(200,137,77,0.8)]')} />
      {label}
    </button>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-xl" aria-busy="true" aria-label="Carregando música">
      <Skeleton className="mx-auto mt-6 aspect-square w-full max-w-[300px] rounded-full" />
      <Skeleton className="mx-auto mt-8 h-8 w-2/3 rounded-full" />
      <Skeleton className="mx-auto mt-3 h-4 w-1/3 rounded-full" />
      <Skeleton className="mt-8 h-20 w-full rounded-2xl" />
    </div>
  );
}

export function SongDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const player = usePlayer();
  const { currentTime, duration: playerDuration } = usePlayerTime();
  const toggleFavorite = useToggleFavorite();
  const updateSong = useUpdateSong();
  const [editOpen, setEditOpen] = useState(false);
  const [tapOpen, setTapOpen] = useState(false);
  const [repeat, setRepeat] = useState(false);

  const songQuery = useQuery({
    queryKey: songKeys.detail(id),
    queryFn: () => fetchSong(id),
    placeholderData: () => findSongInCache(queryClient, id),
    enabled: Boolean(id),
  });
  const song = songQuery.data ?? null;

  const urlQuery = useQuery({
    queryKey: songKeys.signedUrl(song?.file_path ?? ''),
    queryFn: () => createSignedSongUrl(song!.file_path),
    enabled: Boolean(song),
    staleTime: 50 * 60 * 1000,
  });

  const adjacentQuery = useQuery({
    queryKey: songKeys.adjacent(id),
    queryFn: () => fetchAdjacentSongs(song!),
    enabled: Boolean(song),
  });

  const isActive = Boolean(song) && player.track?.songId === song?.id;
  const playing = isActive && player.isPlaying;

  useEffect(() => {
    player.audio.loop = isActive && repeat;
  }, [player.audio, isActive, repeat]);

  if (songQuery.isPending) return <DetailSkeleton />;

  if (songQuery.isError) {
    return (
      <StateMessage
        mood="surpreso"
        title="Opa, não consegui abrir essa música"
        description={friendlyError(songQuery.error)}
        action={<Button onClick={() => void songQuery.refetch()}>Tentar de novo</Button>}
      />
    );
  }

  if (!song) {
    return (
      <StateMessage
        mood="surpreso"
        title="Não encontrei essa música"
        description="Ela pode ter sido excluída da sua biblioteca."
        action={<Button onClick={() => navigate('/biblioteca')}>Ir para a biblioteca</Button>}
      />
    );
  }

  const tempo = effectiveTempo(song.bpm, song.bpm_detected);
  const offset = song.beat_offset_seconds ?? 0;
  const bars = beatsPerBar(song.time_signature);
  const shownDuration = isActive && playerDuration > 0 ? playerDuration : (song.duration_seconds ?? 0);
  const shownTime = isActive ? currentTime : 0;
  const previous = adjacentQuery.data?.previous ?? null;
  const next = adjacentQuery.data?.next ?? null;

  const togglePlay = () => {
    if (isActive) void player.toggle();
    else void player.playSong(song);
  };

  const goTo = (target: Song | null) => {
    if (!target) return;
    const wasPlaying = player.isPlaying;
    navigate(`/musica/${target.id}`, { replace: true });
    if (wasPlaying) void player.playSong(target);
  };

  const toggleClick = () => {
    const enable = !(isActive && player.clickEnabled);
    player.setClickEnabled(enable);
    if (enable && !playing) void player.playSong(song);
    notify.info(enable ? 'Metrônomo junto ligado' : 'Metrônomo junto desligado', { mood: 'principal' });
  };

  const share = async () => {
    const text = shareTextFor(song);
    const ok = await copyText(text);
    if (ok) notify.success('Copiado!', { description: text, mood: 'comemorando' });
    else notify.error('Não consegui copiar o texto.');
  };

  return (
    <div className="mx-auto max-w-xl lg:max-w-4xl">
      <header className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Voltar"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/biblioteca'))}
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-ink-muted">Tocando da sua biblioteca</p>
        <SongMenu song={song} onDeleted={() => navigate('/biblioteca', { replace: true })} />
      </header>

      <div className="mt-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        <Vinyl
          title={song.title}
          playing={playing}
          media={isActive ? player.audio : null}
          tempo={tempo}
          offset={offset}
        />

        <div className="mt-8 lg:mt-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">{song.title}</h1>
              <p className="mt-1 truncate text-[15px] text-ink-muted">{song.artist || 'Artista não informado'}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={song.is_favorite ? 'Remover das favoritas' : 'Favoritar'}
              aria-pressed={song.is_favorite}
              onClick={() => toggleFavorite.mutate(song)}
              className={song.is_favorite ? 'text-accent' : 'text-ink-muted'}
            >
              <Heart className="h-6 w-6" fill={song.is_favorite ? 'currentColor' : 'none'} />
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="tabular rounded-full bg-accent px-4 py-1.5 text-sm font-bold text-accent-foreground shadow-glow-sm">
              {formatBpm(song.bpm)} BPM
            </span>
            {song.musical_key && (
              <span className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold text-ink">
                Tom {keyLabel(song.musical_key)}
              </span>
            )}
            <span className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold text-ink">
              {song.time_signature}
            </span>
            {song.tags.map((tag) => (
              <span key={tag} className="rounded-full border border-line/70 px-3 py-1.5 text-xs font-semibold text-ink-muted">
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-6">
            {urlQuery.data ? (
              <Waveform
                key={isActive ? 'ativo' : 'desenho'}
                media={isActive ? player.audio : null}
                url={isActive ? undefined : urlQuery.data}
                tempo={tempo}
                offset={offset}
                beatsPerBar={bars}
                onSeekRequest={(t) => void player.playSong(song, { startAt: t })}
              />
            ) : urlQuery.isError ? (
              <p className="py-6 text-center text-sm text-danger">Não consegui carregar o áudio dessa música.</p>
            ) : (
              <Skeleton className="h-[76px] w-full rounded-xl" />
            )}
            <div className="tabular mt-2 flex justify-between text-xs font-semibold text-ink-muted">
              <span>{formatDuration(shownTime)}</span>
              <span>{formatDuration(shownDuration)}</span>
            </div>
            <label htmlFor="posicao" className="sr-only">
              Posição da música
            </label>
            <input
              id="posicao"
              type="range"
              className="sr-only"
              min={0}
              max={Math.max(1, Math.floor(shownDuration))}
              value={Math.floor(shownTime)}
              onChange={(e) => (isActive ? player.seek(Number(e.target.value)) : void player.playSong(song, { startAt: Number(e.target.value) }))}
            />
          </div>

          <div className="mt-6">
            <PlayerControls
              playing={playing}
              loading={isActive && player.isLoading}
              repeat={repeat}
              onToggle={togglePlay}
              onPrevious={() => {
                if (isActive && currentTime > 3) player.seek(0);
                else goTo(previous);
              }}
              onNext={() => goTo(next)}
              onRepeat={() => setRepeat((r) => !r)}
              canPrevious={Boolean(previous) || (isActive && currentTime > 3)}
              canNext={Boolean(next)}
            />
          </div>

          <div className="mt-8 grid grid-cols-4 gap-1 rounded-3xl border border-line bg-surface/60 p-1.5">
            <ActionButton icon={Timer} label="Metrônomo junto" onClick={toggleClick} active={isActive && player.clickEnabled} />
            <ActionButton icon={Hand} label="Tap tempo" onClick={() => setTapOpen(true)} />
            <ActionButton icon={Pencil} label="Editar" onClick={() => setEditOpen(true)} />
            <ActionButton icon={Share2} label="Compartilhar" onClick={() => void share()} />
          </div>

          <VolumeControls className="mt-4 rounded-3xl border border-line bg-surface/60 px-5 py-3" />

          {song.notes && (
            <section className="mt-6 rounded-3xl border border-line bg-surface/60 p-5">
              <h2 className="font-sans text-sm font-bold uppercase tracking-wider text-ink-muted">Anotações</h2>
              <p className="mt-2 whitespace-pre-wrap text-[15px] text-ink">{song.notes}</p>
            </section>
          )}
        </div>
      </div>

      <EditSongDialog song={song} open={editOpen} onOpenChange={setEditOpen} />
      <Dialog open={tapOpen} onOpenChange={setTapOpen}>
        <DialogContent>
          <DialogHeader className="items-center pr-0 text-center">
            <DialogTitle>Tap tempo</DialogTitle>
            <DialogDescription>
              Toque acompanhando a música. BPM atual: <strong className="text-ink">{formatBpm(song.bpm)}</strong>
            </DialogDescription>
          </DialogHeader>
          <TapTempoPanel
            keyboard
            useLabel="Salvar este BPM"
            onUse={(value) => {
              updateSong.mutate(
                { id: song.id, patch: { bpm: Math.round(value), bpm_source: 'tap' } },
                {
                  onSuccess: () => {
                    notify.success(`BPM atualizado para ${formatBpm(value)}`, { mood: 'comemorando' });
                    setTapOpen(false);
                  },
                  onError: (error) => notify.error(friendlyError(error, 'Não consegui salvar o BPM.')),
                },
              );
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
