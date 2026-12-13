import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioDecodeError, decodeToMono } from '@/lib/audio/decode';
import { analyzeBpm, NoBeatsError, type BpmAnalysis } from '@/lib/audio/bpm';
import { validateAudioFile, type FileProblem } from '@/lib/audio/validateFile';
import { extractAudioFromVideo, isVideoFile, VideoAudioError } from '@/lib/audio/videoAudio';

export type AnalysisState =
  | { phase: 'select' }
  | { phase: 'analyzing'; file: File; progress: number; extractingVideo: boolean }
  | { phase: 'error'; file: File | null; problem: FileProblem }
  | { phase: 'result'; file: File; analysis: BpmAnalysis };

/** Orquestra validação → decodificação → detecção, com progresso e cancelamento. */
export function useBpmAnalysis() {
  const [state, setState] = useState<AnalysisState>({ phase: 'select' });
  const runId = useRef(0);
  const fakeTimer = useRef<number | null>(null);

  const stopFake = () => {
    if (fakeTimer.current !== null) window.clearInterval(fakeTimer.current);
    fakeTimer.current = null;
  };

  useEffect(() => () => stopFake(), []);

  const setProgress = (id: number, progress: number) => {
    if (runId.current !== id) return;
    setState((s) => (s.phase === 'analyzing' ? { ...s, progress: Math.max(s.progress, progress) } : s));
  };

  const start = useCallback(async (file: File) => {
    const problem = validateAudioFile(file);
    if (problem) {
      setState({ phase: 'error', file, problem });
      return;
    }
    const id = ++runId.current;
    const video = isVideoFile(file);
    setState({ phase: 'analyzing', file, progress: 0.03, extractingVideo: video });

    // A decodificação não informa progresso: avançamos devagar até 38%.
    stopFake();
    fakeTimer.current = window.setInterval(() => {
      setState((s) =>
        s.phase === 'analyzing' && runId.current === id && s.progress < 0.38
          ? { ...s, progress: s.progress + (0.38 - s.progress) * 0.12 }
          : s,
      );
    }, 180);

    try {
      // Do vídeo só interessa o som: daqui em diante o app trabalha com um arquivo de áudio.
      let audioFile = file;
      if (video) {
        audioFile = await extractAudioFromVideo(file);
        if (runId.current !== id) return;
        setState((s) => (s.phase === 'analyzing' ? { ...s, extractingVideo: false } : s));
      }
      const buffer = await decodeToMono(audioFile);
      stopFake();
      if (runId.current !== id) return;
      setProgress(id, 0.4);

      // Durante a busca principal também avançamos devagar até 0,4 + 0,6 × 0,5.
      fakeTimer.current = window.setInterval(() => {
        setState((s) =>
          s.phase === 'analyzing' && runId.current === id && s.progress < 0.68
            ? { ...s, progress: s.progress + (0.68 - s.progress) * 0.1 }
            : s,
        );
      }, 200);

      const analysis = await analyzeBpm(buffer, (f) => {
        if (f >= 0.55) stopFake();
        setProgress(id, 0.4 + 0.6 * f);
      });
      stopFake();
      if (runId.current !== id) return;
      setState({ phase: 'result', file: audioFile, analysis });
    } catch (error) {
      stopFake();
      if (runId.current !== id) return;
      if (error instanceof VideoAudioError) {
        setState({ phase: 'error', file, problem: { title: error.title, message: error.message } });
      } else if (error instanceof NoBeatsError) {
        setState({
          phase: 'error',
          file,
          problem: {
            title: 'Não encontrei batidas',
            message: 'Esse áudio parece não ter um ritmo marcado (ou é muito curto). Tente outra música ou use o tap tempo no metrônomo.',
          },
        });
      } else {
        setState({
          phase: 'error',
          file,
          problem: {
            title: 'Não consegui ler esse arquivo',
            message:
              error instanceof AudioDecodeError && error.message !== new AudioDecodeError().message
                ? error.message
                : 'Não consegui ler esse arquivo. Tente outro formato (MP3 ou WAV).',
          },
        });
      }
    }
  }, []);

  const reset = useCallback(() => {
    runId.current += 1;
    stopFake();
    setState({ phase: 'select' });
  }, []);

  return { state, start, reset };
}
