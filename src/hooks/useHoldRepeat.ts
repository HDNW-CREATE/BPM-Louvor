import { useCallback, useEffect, useRef } from 'react';

/**
 * Botão que repete enquanto está pressionado e vai acelerando
 * (usado no −/+ do metrônomo).
 */
export function useHoldRepeat(action: () => void) {
  const actionRef = useRef(action);
  const timer = useRef<number | null>(null);
  const delay = useRef(380);

  useEffect(() => {
    actionRef.current = action;
  }, [action]);

  const stop = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    delay.current = 380;
  }, []);

  const loop = useCallback(() => {
    actionRef.current();
    delay.current = Math.max(35, delay.current * 0.82);
    timer.current = window.setTimeout(loop, delay.current);
  }, []);

  const start = useCallback(() => {
    stop();
    actionRef.current();
    timer.current = window.setTimeout(loop, delay.current);
  }, [loop, stop]);

  useEffect(() => stop, [stop]);

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      start();
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        actionRef.current();
      }
    },
  };
}
