import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useLocation, useOutlet } from 'react-router-dom';
import { useEffect } from 'react';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { MiniPlayer } from '@/components/player/MiniPlayer';
import { usePlayer } from '@/features/player/PlayerProvider';

/** Layout das telas logadas: navegação inferior (celular) ou lateral (desktop) + mini-player. */
export function AppLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const reduceMotion = useReducedMotion();
  const { track } = usePlayer();

  const onOwnPlayer = Boolean(track?.songId) && location.pathname === `/musica/${track?.songId}`;
  const onPreview = track?.key === 'preview' && location.pathname === '/analisar';
  const hideMini = onOwnPlayer || onPreview;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="min-h-dvh lg:pl-[260px]">
      <Sidebar />
      <main
        id="conteudo"
        className="mx-auto w-full max-w-3xl px-4 pb-[calc(var(--nav-height)+var(--mini-player-height)+env(safe-area-inset-bottom)+32px)] pt-[calc(env(safe-area-inset-top)+16px)] sm:px-6 lg:max-w-5xl lg:px-10 lg:pb-32 lg:pt-10"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
      <MiniPlayer hidden={hideMini} />
      <BottomNav />
    </div>
  );
}
