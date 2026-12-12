import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateMessage } from '@/components/common/StateMessage';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70dvh] items-center justify-center">
      <StateMessage
        mood="surpreso"
        size={180}
        title="Opa! Essa página nadou pra longe."
        description="O endereço pode estar errado ou a página não existe mais."
        action={
          <Button asChild size="lg">
            <Link to="/">
              <Home className="h-5 w-5" />
              Voltar ao início
            </Link>
          </Button>
        }
      />
    </div>
  );
}
