import { useState } from 'react';
import { Fish } from 'lucide-react';
import { mascotSrc } from '@/components/mascot/Mascot';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  url: string | null;
  name: string;
  size?: number;
  className?: string;
}

/** Foto do usuário ou, por padrão, o peixinho principal (com ícone de reserva se a imagem faltar). */
export function UserAvatar({ url, name, size = 44, className }: UserAvatarProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const fallback = mascotSrc('principal');
  const src = [url, fallback].find((s): s is string => !!s && !failed.includes(s));
  const isPhoto = !!url && src === url;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-accent/60 bg-sand',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          key={src}
          src={src}
          alt={isPhoto ? `Foto de ${name}` : 'Avatar padrão: peixinho do BPM Louvor'}
          width={size}
          height={size}
          className={cn('h-full w-full', isPhoto ? 'object-cover' : 'object-contain p-0.5')}
          onError={() => setFailed((list) => [...list, src])}
        />
      ) : (
        <Fish
          role="img"
          aria-label="Avatar padrão: peixinho do BPM Louvor"
          className="text-accent-deep"
          style={{ width: size * 0.55, height: size * 0.55 }}
        />
      )}
    </span>
  );
}
