import { useCallback, useRef, useState } from 'react';
import { TapTempo, type TapTempoState } from '@/lib/audio/tapTempo';

export function useTapTempo() {
  const tapper = useRef<TapTempo | null>(null);
  tapper.current ??= new TapTempo();
  const [state, setState] = useState<TapTempoState>({ bpm: null, taps: 0, stable: false });

  const tap = useCallback(() => {
    const next = tapper.current!.tap(performance.now());
    setState(next);
    return next;
  }, []);

  const reset = useCallback(() => {
    tapper.current!.reset();
    setState({ bpm: null, taps: 0, stable: false });
  }, []);

  return { ...state, tap, reset };
}
