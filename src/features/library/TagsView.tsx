import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StateMessage } from '@/components/common/StateMessage';
import { fetchSongStatsRows, songKeys } from '@/lib/songs';
import { friendlyError } from '@/lib/errors';
import { SongResults, type LibraryView } from './SongResults';
import type { SongFilters } from '@/types/song';

interface TagsViewProps {
  selected: string | null;
  onSelect: (tag: string | null) => void;
  view: LibraryView;
  baseFilters: SongFilters;
}

/** Aba "Por tag": lista as tags com a contagem e mostra as músicas da tag escolhida. */
export function TagsView({ selected, onSelect, view, baseFilters }: TagsViewProps) {
  const query = useQuery({ queryKey: songKeys.stats, queryFn: fetchSongStatsRows });

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    query.data?.forEach((row) => row.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
  }, [query.data]);

  if (selected) {
    return (
      <div>
        <div className="mb-4 flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => onSelect(null)}>
            <ArrowLeft className="h-4 w-4" />
            Todas as tags
          </Button>
          <span className="rounded-full bg-accent px-3 py-1.5 text-sm font-bold text-accent-foreground">{selected}</span>
        </div>
        <SongResults filters={{ ...baseFilters, tags: [selected] }} view={view} hasActiveFilters />
      </div>
    );
  }

  if (query.isPending) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-[22px]" />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <StateMessage
        mood="surpreso"
        title="Opa, não consegui carregar"
        description={friendlyError(query.error)}
        action={<Button onClick={() => void query.refetch()}>Tentar de novo</Button>}
      />
    );
  }

  if (tags.length === 0) {
    return (
      <StateMessage
        mood="lendo-biblia"
        title="Nenhuma tag ainda"
        description="Ao salvar ou editar um louvor, marque tags como Adoração, Ceia ou Abertura para organizar por momento do culto."
      />
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {tags.map(([tag, count]) => (
        <li key={tag}>
          <button
            type="button"
            onClick={() => onSelect(tag)}
            className="flex h-full min-h-24 w-full flex-col justify-between rounded-[22px] border border-line bg-card-feature p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-glow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Tag className="h-5 w-5 text-accent-bright" />
            <span>
              <span className="block truncate font-serif text-xl font-semibold text-ink">{tag}</span>
              <span className="text-sm text-ink-muted">
                {count} {count === 1 ? 'louvor' : 'louvores'}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
