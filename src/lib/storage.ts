/** Acesso seguro ao localStorage (pode falhar em modo privado ou com o armazenamento cheio). */
export const safeStorage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Sem armazenamento disponível: segue sem persistir.
    }
  },
  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignorado de propósito.
    }
  },
};

export const STORAGE_KEYS = {
  onboardingSeen: 'bpm-louvor:onboarding-visto',
  libraryView: 'bpm-louvor:biblioteca-visualizacao',
  metronome: 'bpm-louvor:metronomo',
  volumes: 'bpm-louvor:volumes',
} as const;
