import { cn } from '@/lib/utils';

interface HighlightTitleProps {
  before?: string;
  highlight: string;
  after?: string;
  as?: 'h1' | 'h2';
  className?: string;
}

/** Título serifado grande com uma palavra em caramelo (ex.: "Sua Biblioteca"). */
export function HighlightTitle({ before, highlight, after, as: Tag = 'h1', className }: HighlightTitleProps) {
  return (
    <Tag className={cn('font-serif text-[2.1rem] font-semibold leading-[1.1] text-ink sm:text-5xl', className)}>
      {before && <>{before} </>}
      <span className="italic text-accent">{highlight}</span>
      {after && <> {after}</>}
    </Tag>
  );
}
