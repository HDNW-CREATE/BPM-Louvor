import { Music2 } from 'lucide-react';
import { cn, hashString } from '@/lib/utils';
import { initialsFromTitle } from '@/lib/format';

/** Pares de gradiente marrom/caramelo para as capas geradas. */
const PALETTES: [string, string][] = [
  ['#8B5A2B', '#2C1F17'],
  ['#C8894D', '#4D3829'],
  ['#A86F3D', '#221812'],
  ['#6E4526', '#1A120D'],
  ['#E3AE72', '#8B5A2B'],
  ['#9C6B43', '#3A2A1F'],
  ['#7A4E2C', '#2C1F17'],
  ['#B97A45', '#3A2A1F'],
  ['#D49A5E', '#5C3B22'],
];

export function coverPalette(title: string): { from: string; to: string; angle: number } {
  const hash = hashString(title.trim().toLowerCase() || 'louvor');
  const [from, to] = PALETTES[hash % PALETTES.length];
  const angle = 115 + ((hash >>> 4) % 7) * 15;
  return { from, to, angle };
}

interface SongCoverProps {
  title: string;
  className?: string;
  /** Tamanho do texto das iniciais */
  textClassName?: string;
  showIcon?: boolean;
  rounded?: string;
}

/** Capa automática: gradiente marrom/caramelo (pelo hash do título) + iniciais em serifada. */
export function SongCover({ title, className, textClassName, showIcon = true, rounded = 'rounded-2xl' }: SongCoverProps) {
  const { from, to, angle } = coverPalette(title);
  return (
    <div
      aria-hidden="true"
      className={cn('relative flex aspect-square items-center justify-center overflow-hidden', rounded, className)}
      style={{ backgroundImage: `linear-gradient(${angle}deg, ${from} 0%, ${to} 100%)` }}
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle at 30% 25%, rgba(243,231,211,0.22), transparent 45%), radial-gradient(circle at 80% 90%, rgba(26,18,13,0.55), transparent 55%)',
        }}
      />
      <div className="absolute -bottom-6 -right-6 h-2/3 w-2/3 rounded-full border border-sand/10" />
      <div className="absolute -bottom-10 -right-10 h-[90%] w-[90%] rounded-full border border-sand/5" />
      <span
        className={cn(
          'relative font-serif text-3xl font-semibold tracking-wide text-ink drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]',
          textClassName,
        )}
      >
        {initialsFromTitle(title)}
      </span>
      {showIcon && <Music2 className="absolute bottom-2.5 left-2.5 h-4 w-4 text-sand/70" strokeWidth={2} />}
    </div>
  );
}
