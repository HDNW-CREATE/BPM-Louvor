import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mascot } from '@/components/mascot/Mascot';
import { supabase } from '@/lib/supabase';
import { notify } from '@/lib/notify';
import { friendlyError } from '@/lib/errors';

const CONFIRM_WORD = 'EXCLUIR';

/** Exclusão da conta com confirmação dupla (aviso + digitar EXCLUIR). */
export function DeleteAccountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setTyped('');
    }
  }, [open]);

  const remove = async () => {
    setBusy(true);
    const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    if (error) {
      setBusy(false);
      notify.error(friendlyError(error, 'Não consegui excluir a conta agora. Tente mais tarde.'));
      return;
    }
    await supabase.auth.signOut({ scope: 'local' });
    setBusy(false);
    onOpenChange(false);
    notify.info('Sua conta foi excluída. Até breve! 🙏', { mood: 'orando' });
    navigate('/entrar', { replace: true });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="text-center">
        <div className="mx-auto mb-2">
          <Mascot mood="surpreso" size={120} />
        </div>
        {step === 1 ? (
          <>
            <DialogHeader className="items-center pr-0 text-center">
              <DialogTitle>Excluir sua conta?</DialogTitle>
              <DialogDescription>
                Todas as suas músicas, arquivos de áudio e dados do perfil serão apagados para sempre. Isso não pode ser
                desfeito.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="sm:justify-center">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={() => setStep(2)}>
                Quero excluir
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader className="items-center pr-0 text-center">
              <DialogTitle>Última confirmação</DialogTitle>
              <DialogDescription>
                Digite <strong className="text-ink">{CONFIRM_WORD}</strong> para confirmar.
              </DialogDescription>
            </DialogHeader>
            <label htmlFor="confirmar-exclusao" className="sr-only">
              Digite {CONFIRM_WORD}
            </label>
            <Input
              id="confirmar-exclusao"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              className="text-center font-bold tracking-widest"
            />
            <DialogFooter className="sm:justify-center">
              <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
                Cancelar
              </Button>
              <Button variant="destructive" disabled={typed.trim().toUpperCase() !== CONFIRM_WORD || busy} onClick={() => void remove()}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Excluir minha conta
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
