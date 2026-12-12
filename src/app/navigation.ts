import { AudioWaveform, Home, Library, Timer, User } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Início', icon: Home, end: true },
  { to: '/biblioteca', label: 'Biblioteca', icon: Library, end: false },
  { to: '/analisar', label: 'Analisar', icon: AudioWaveform, end: false, primary: true },
  { to: '/metronomo', label: 'Metrônomo', icon: Timer, end: false },
  { to: '/perfil', label: 'Perfil', icon: User, end: false },
] as const;
