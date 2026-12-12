/**
 * Relógio do agendador do metrônomo. Roda num Worker porque timers de abas em
 * segundo plano são estrangulados pelo navegador; aqui eles continuam regulares.
 * O som NÃO é gerado aqui: este relógio só acorda o agendador da Web Audio API.
 */
type TimerMessage = { type: 'start'; intervalMs: number } | { type: 'stop' };

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<TimerMessage>) => void) | null;
  postMessage: (message: string) => void;
};

let timer: ReturnType<typeof setInterval> | null = null;

scope.onmessage = (event) => {
  const data = event.data;
  if (data.type === 'start') {
    if (timer !== null) clearInterval(timer);
    timer = setInterval(() => scope.postMessage('tick'), data.intervalMs);
  } else if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
};
