import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Fish } from 'lucide-react';
import { cn } from '@/lib/utils';

export type MascotMood =
  | 'principal'
  | 'acenando'
  | 'pensativo'
  | 'comemorando'
  | 'surpreso'
  | 'lendo-biblia'
  | 'orando'
  | 'massinha';

const MASCOT_FILES: Record<MascotMood, string> = {
  principal: '/mascote/peixe-principal.png',
  acenando: '/mascote/peixe-acenando.png',
  pensativo: '/mascote/peixe-pensativo.png',
  comemorando: '/mascote/peixe-comemorando.png',
  surpreso: '/mascote/peixe-surpreso.png',
  'lendo-biblia': '/mascote/peixe-lendo-biblia.png',
  orando: '/mascote/peixe-orando.png',
  massinha: '/mascote/peixe-massinha-cena.png',
};

const MASCOT_ALT: Record<MascotMood, string> = {
  principal: 'Peixinho do BPM Louvor sorrindo',
  acenando: 'Peixinho acenando, feliz',
  pensativo: 'Peixinho pensativo, com a mão no queixo',
  comemorando: 'Peixinho comemorando com estrelinhas',
  surpreso: 'Peixinho surpreso, de boca aberta',
  'lendo-biblia': 'Peixinho de óculos lendo a Bíblia',
  orando: 'Peixinho orando de olhos fechados',
  massinha: 'Peixinho de massinha nadando no fundo do mar',
};

export function mascotSrc(mood: MascotMood): string {
  return MASCOT_FILES[mood];
}

export interface MascotProps {
  mood: MascotMood;
  /** Tamanho em px (padrão 160) */
  size?: number;
  /** Flutuação suave em loop */
  float?: boolean;
  /** Balão de fala opcional ao lado */
  message?: string;
  /** Carregamento imediato (usar no splash) */
  eager?: boolean;
  /** Posição do balão em relação ao peixinho */
  messageSide?: 'right' | 'bottom';
  className?: string;
}

export function Mascot({
  mood,
  size = 160,
  float = false,
  message,
  eager = false,
  messageSide = 'right',
  className,
}: MascotProps) {
  const reduceMotion = useReducedMotion();
  const [failed, setFailed] = useState(false);
  const [prevMood, setPrevMood] = useState(mood);
  if (prevMood !== mood) {
    setPrevMood(mood);
    setFailed(false);
  }

  const shouldFloat = float && !reduceMotion;

  const figure = (
    <motion.div
      key={mood}
      initial={reduceMotion ? false : { scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      className="shrink-0"
      style={{ width: size, height: size }}
    >
      <motion.div
        className="h-full w-full"
        animate={shouldFloat ? { y: [0, -4, 0] } : undefined}
        transition={shouldFloat ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } : undefined}
      >
        {failed ? (
          <div
            role="img"
            aria-label={MASCOT_ALT[mood]}
            className="flex h-full w-full items-center justify-center rounded-full bg-sand/10 text-accent-bright"
          >
            <Fish style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={1.5} />
          </div>
        ) : (
          <img
            src={MASCOT_FILES[mood]}
            alt={MASCOT_ALT[mood]}
            width={size}
            height={size}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
            onError={() => setFailed(true)}
            className={cn(
              'h-full w-full select-none',
              // "massinha" é uma cena inteira, com fundo: vira um quadro de cantos arredondados
              mood === 'massinha'
                ? 'rounded-3xl object-cover shadow-card'
                : 'object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]',
            )}
          />
        )}
      </motion.div>
    </motion.div>
  );

  if (!message) {
    return <div className={cn('inline-flex', className)}>{figure}</div>;
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-3',
        messageSide === 'bottom' && 'flex-col text-center',
        className,
      )}
    >
      {figure}
      <motion.p
        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.25 }}
        className={cn(
          'relative max-w-[260px] rounded-2xl border border-line bg-surface px-4 py-3 text-[15px] leading-snug text-ink shadow-card',
        )}
      >
        {message}
      </motion.p>
    </div>
  );
}
