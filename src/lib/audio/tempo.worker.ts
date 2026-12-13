/** Roda a detecção de andamento fora da tela principal, para a interface não travar. */
import { detectTempo, type TempoResult } from './tempoDetector';

export interface TempoRequest {
  samples: Float32Array;
  sampleRate: number;
}

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<TempoRequest>) => void) | null;
  postMessage: (message: TempoResult | null) => void;
};

scope.onmessage = (event) => {
  scope.postMessage(detectTempo(event.data.samples, event.data.sampleRate));
};
