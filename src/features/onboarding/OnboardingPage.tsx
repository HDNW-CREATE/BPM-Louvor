import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Mascot, type MascotMood } from '@/components/mascot/Mascot';
import { safeStorage, STORAGE_KEYS } from '@/lib/storage';
import { cn } from '@/lib/utils';

const STEPS: { mood: MascotMood; title: string; highlight: string; text: string }[] = [
  {
    mood: 'acenando',
    title: 'Bem-vindo ao',
    highlight: 'BPM Louvor!',
    text: 'Descubra o BPM de qualquer louvor em segundos.',
  },
  {
    mood: 'pensativo',
    title: 'Eu escuto as',
    highlight: 'batidas',
    text: 'Envie a música, eu escuto as batidas e calculo o andamento pra você.',
  },
  {
    mood: 'massinha',
    title: 'Sua biblioteca,',
    highlight: 'no ritmo certo',
    text: 'Monte sua biblioteca e encontre rapidinho o louvor no andamento certo.',
  },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [[index, direction], setPage] = useState<[number, number]>([0, 0]);
  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;

  const finish = () => {
    safeStorage.set(STORAGE_KEYS.onboardingSeen, '1');
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from && from !== '/boas-vindas' ? from : '/entrar', { replace: true });
  };

  const go = (next: number) => {
    if (next < 0 || next >= STEPS.length) return;
    setPage([next, next > index ? 1 : -1]);
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -400) go(index + 1);
    else if (info.offset.x > 60 || info.velocity.x > 400) go(index - 1);
  };

  return (
    <div className="flex min-h-dvh flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+28px)] pt-[calc(env(safe-area-inset-top)+16px)]">
      <div className="flex justify-end">
        {!isLast && (
          <Button variant="ghost" size="sm" onClick={finish}>
            Pular
          </Button>
        )}
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.section
            key={index}
            custom={direction}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * -60 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={onDragEnd}
            className="flex w-full max-w-md cursor-grab flex-col items-center text-center active:cursor-grabbing"
            aria-roledescription="slide"
            aria-label={`Passo ${index + 1} de ${STEPS.length}`}
          >
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute h-64 w-64 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(200,137,77,0.35) 0%, transparent 70%)' }}
              />
              <Mascot mood={step.mood} size={step.mood === 'massinha' ? 250 : 220} float eager />
            </div>
            <h1 className="mt-8 font-serif text-4xl font-semibold leading-tight text-ink">
              {step.title} <span className="italic text-accent">{step.highlight}</span>
            </h1>
            <p className="mt-4 max-w-xs text-[17px] leading-relaxed text-ink-muted">{step.text}</p>
          </motion.section>
        </AnimatePresence>
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="mb-7 flex justify-center gap-2" role="tablist" aria-label="Páginas do tutorial">
          {STEPS.map((s, i) => (
            <button
              key={s.mood}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Ir para o passo ${i + 1}`}
              onClick={() => go(i)}
              className="flex h-11 w-8 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span
                className={cn(
                  'h-2.5 rounded-full transition-all duration-300',
                  i === index ? 'w-7 bg-accent shadow-glow-sm' : 'w-2.5 bg-line',
                )}
              />
            </button>
          ))}
        </div>
        <Button size="lg" className="w-full" onClick={() => (isLast ? finish() : go(index + 1))}>
          {isLast ? 'Começar' : 'Próximo'}
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
