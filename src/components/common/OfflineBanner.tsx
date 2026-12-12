import { AnimatePresence, motion } from 'framer-motion';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { mascotSrc } from '@/components/mascot/Mascot';

export function OfflineBanner() {
  const online = useOnlineStatus();
  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          role="status"
          aria-live="polite"
          className="safe-top fixed inset-x-0 top-0 z-[60] border-b border-line bg-surface/95 backdrop-blur"
        >
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2">
            <img
              src={mascotSrc('orando')}
              alt="Peixinho orando de olhos fechados"
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <p className="text-sm text-ink">
              <strong className="font-semibold">Sem conexão.</strong>{' '}
              <span className="text-ink-muted">Assim que voltar, continuo de onde paramos.</span>
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
