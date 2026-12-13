import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthProvider';
import { SyncedClick } from '@/lib/audio/metronome';
import { effectiveTempo } from '@/lib/audio/beatMarkers';
import { parseVolumes, VolumeMixer, type VolumeLevels } from '@/lib/audio/volume';
import { beatsPerBar } from '@/lib/constants';
import { safeStorage, STORAGE_KEYS } from '@/lib/storage';
import { createSignedSongUrl, songKeys } from '@/lib/songs';
import { notify } from '@/lib/notify';
import { friendlyError } from '@/lib/errors';
import type { Song } from '@/types/song';

export interface PlayerTrack {
  /** Identificador do que está tocando (id da música ou "preview") */
  key: string;
  songId: string | null;
  title: string;
  artist: string | null;
  src: string;
  filePath: string | null;
  /** Andamento preciso usado para sincronizar o clique */
  tempo: number;
  /** BPM exibido */
  bpm: number;
  beatOffset: number;
  timeSignature: string;
}

interface PlayerContextValue {
  audio: HTMLAudioElement;
  track: PlayerTrack | null;
  isPlaying: boolean;
  isLoading: boolean;
  clickEnabled: boolean;
  volumes: VolumeLevels;
  playSong: (song: Song, options?: { startAt?: number; autoplay?: boolean }) => Promise<void>;
  loadTrack: (track: PlayerTrack, options?: { autoplay?: boolean; startAt?: number }) => Promise<void>;
  play: () => Promise<void>;
  pause: () => void;
  toggle: () => Promise<void>;
  seek: (time: number) => void;
  stop: () => void;
  setClickEnabled: (enabled: boolean) => void;
  setVolume: (which: keyof VolumeLevels, level: number) => void;
  updateTrack: (patch: Partial<Omit<PlayerTrack, 'key' | 'src'>>) => void;
}

interface PlayerTimeValue {
  currentTime: number;
  duration: number;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);
const PlayerTimeContext = createContext<PlayerTimeValue>({ currentTime: 0, duration: 0 });

const SIGNED_URL_STALE_MS = 50 * 60 * 1000;

export function trackFromSong(song: Song, src: string): PlayerTrack {
  return {
    key: song.id,
    songId: song.id,
    title: song.title,
    artist: song.artist,
    src,
    filePath: song.file_path,
    tempo: effectiveTempo(song.bpm, song.bpm_detected),
    bpm: song.bpm,
    beatOffset: song.beat_offset_seconds ?? 0,
    timeSignature: song.time_signature,
  };
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [audio] = useState(() => {
    const el = new Audio();
    el.preload = 'metadata';
    return el;
  });
  const [click] = useState(() => new SyncedClick(audio));
  const [mixer] = useState(() => new VolumeMixer(audio));
  const [volumes, setVolumes] = useState(() => parseVolumes(safeStorage.get(STORAGE_KEYS.volumes)));
  const [track, setTrack] = useState<PlayerTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [clickEnabled, setClickEnabledState] = useState(false);
  const [time, setTime] = useState<PlayerTimeValue>({ currentTime: 0, duration: 0 });
  const trackRef = useRef<PlayerTrack | null>(null);
  const lastRefresh = useRef(0);

  useEffect(() => {
    trackRef.current = track;
  }, [track]);

  // Eventos do elemento de áudio
  useEffect(() => {
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsLoading(true);
    const onReady = () => setIsLoading(false);
    const onTime = () => setTime({ currentTime: audio.currentTime, duration: audio.duration || 0 });
    const onError = () => {
      setIsLoading(false);
      setIsPlaying(false);
      const current = trackRef.current;
      // Link assinado expirou? Gera outro e continua de onde parou.
      if (current?.filePath && Date.now() - lastRefresh.current > 20000) {
        lastRefresh.current = Date.now();
        const resumeAt = audio.currentTime;
        createSignedSongUrl(current.filePath)
          .then((url) => {
            queryClient.setQueryData(songKeys.signedUrl(current.filePath!), url);
            setTrack((t) => (t && t.key === current.key ? { ...t, src: url } : t));
            audio.src = url;
            audio.currentTime = resumeAt;
          })
          .catch(() => notify.error('Não consegui tocar essa música agora.'));
      } else if (current) {
        notify.error('Não consegui tocar esse áudio.');
      }
    };
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onReady);
    audio.addEventListener('playing', onReady);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('durationchange', onTime);
    audio.addEventListener('loadedmetadata', onTime);
    audio.addEventListener('seeked', onTime);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onReady);
      audio.removeEventListener('playing', onReady);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('durationchange', onTime);
      audio.removeEventListener('loadedmetadata', onTime);
      audio.removeEventListener('seeked', onTime);
      audio.removeEventListener('error', onError);
    };
  }, [audio, queryClient]);

  // Clique sincronizado
  useEffect(() => {
    if (track) click.setTiming(track.tempo, track.beatOffset, beatsPerBar(track.timeSignature));
  }, [click, track]);

  useEffect(() => {
    if (clickEnabled && isPlaying) void click.start();
    else click.stop();
  }, [click, clickEnabled, isPlaying]);

  useEffect(() => () => click.dispose(), [click]);

  // Volumes da música e do clique (ficam salvos no aparelho)
  useEffect(() => {
    mixer.setMusic(volumes.music);
    mixer.setClick(volumes.click);
    safeStorage.set(STORAGE_KEYS.volumes, JSON.stringify(volumes));
  }, [mixer, volumes]);

  const setVolume = useCallback<PlayerContextValue['setVolume']>((which, level) => {
    setVolumes((v) => ({ ...v, [which]: level }));
  }, []);

  const play = useCallback(async () => {
    try {
      mixer.prepareToPlay();
      await audio.play();
    } catch (error) {
      if ((error as DOMException)?.name === 'NotAllowedError') {
        notify.info('Toque no play para ouvir.');
      } else if ((error as DOMException)?.name !== 'AbortError') {
        notify.error(friendlyError(error, 'Não consegui tocar esse áudio.'));
      }
    }
  }, [audio, mixer]);

  const pause = useCallback(() => audio.pause(), [audio]);

  const loadTrack = useCallback<PlayerContextValue['loadTrack']>(
    async (next, options = {}) => {
      const current = trackRef.current;
      if (!current || current.key !== next.key || current.src !== next.src) {
        audio.pause();
        audio.src = next.src;
        audio.load();
        setTime({ currentTime: 0, duration: 0 });
      }
      trackRef.current = next;
      setTrack(next);
      if (options.startAt != null) audio.currentTime = options.startAt;
      if (options.autoplay) await play();
    },
    [audio, play],
  );

  const playSong = useCallback<PlayerContextValue['playSong']>(
    async (song, options = {}) => {
      const autoplay = options.autoplay ?? true;
      const current = trackRef.current;
      if (current?.songId === song.id) {
        if (options.startAt != null) audio.currentTime = options.startAt;
        if (autoplay) await play();
        return;
      }
      const key = songKeys.signedUrl(song.file_path);
      let url = queryClient.getQueryData<string>(key);
      if (!url) {
        setIsLoading(true);
        try {
          url = await queryClient.fetchQuery({
            queryKey: key,
            queryFn: () => createSignedSongUrl(song.file_path),
            staleTime: SIGNED_URL_STALE_MS,
          });
        } catch (error) {
          setIsLoading(false);
          notify.error(friendlyError(error, 'Não consegui abrir essa música.'));
          return;
        }
        setIsLoading(false);
      }
      if (!url) return;
      await loadTrack(trackFromSong(song, url), { autoplay, startAt: options.startAt });
    },
    [audio, loadTrack, play, queryClient],
  );

  const toggle = useCallback(async () => {
    if (!trackRef.current) return;
    if (audio.paused) await play();
    else audio.pause();
  }, [audio, play]);

  const seek = useCallback(
    (t: number) => {
      if (!Number.isFinite(t)) return;
      audio.currentTime = Math.max(0, Math.min(t, audio.duration || t));
    },
    [audio],
  );

  const stop = useCallback(() => {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    trackRef.current = null;
    setTrack(null);
    setClickEnabledState(false);
    setTime({ currentTime: 0, duration: 0 });
  }, [audio]);

  const updateTrack = useCallback<PlayerContextValue['updateTrack']>((patch) => {
    setTrack((t) => (t ? { ...t, ...patch } : t));
  }, []);

  // Ao sair da conta, para tudo
  useEffect(() => {
    if (!user) stop();
  }, [user, stop]);

  // Controles na tela de bloqueio (Media Session API)
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    if (!track) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist ?? 'BPM Louvor',
      album: `${Math.round(track.bpm)} BPM`,
      artwork: [{ src: '/mascote/icone-512.png', sizes: '512x512', type: 'image/png' }],
    });
    navigator.mediaSession.setActionHandler('play', () => void play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
  }, [track, audio, play]);

  const value = useMemo<PlayerContextValue>(
    () => ({
      audio,
      track,
      isPlaying,
      isLoading,
      clickEnabled,
      volumes,
      playSong,
      loadTrack,
      play,
      pause,
      toggle,
      seek,
      stop,
      setClickEnabled: setClickEnabledState,
      setVolume,
      updateTrack,
    }),
    [audio, track, isPlaying, isLoading, clickEnabled, volumes, playSong, loadTrack, play, pause, toggle, seek, stop, setVolume, updateTrack],
  );

  return (
    <PlayerContext.Provider value={value}>
      <PlayerTimeContext.Provider value={time}>{children}</PlayerTimeContext.Provider>
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer precisa estar dentro de <PlayerProvider>');
  return ctx;
}

export function usePlayerTime(): PlayerTimeValue {
  return useContext(PlayerTimeContext);
}
