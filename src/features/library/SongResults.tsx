import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { SongCard } from '@/components/song/SongCard';
import { SongListItem } from '@/components/song/SongListItem';
import { StateMessage } from '@/components/common/StateMessage';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchSongsPage, songKeys } from '@/lib/songs';
import { PAGE_SIZE } from '@/lib/constants';
import { friendlyError } from '@/lib/errors';
import type { SongFilters } from '@/types/song';

export type LibraryView = 'grade' | 'lista';

interface SongResultsProps {
  filters: SongFilters;
  view: LibraryView;
  hasActiveFilters: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function SongGridSkeleton({ view, count = 6 }: { view: LibraryView; count?: number }) {
  if (view === 'lista') {
    return (
      <div className="grid gap-2" aria-busy="true" aria-label="Carregando músicas">
        {Array.from({ length: count }, (_, i) => (
          <Skeleton key={i} className="h-[72px] rounded-2xl" />
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true" aria-label="Carregando músicas">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-square rounded-[22px]" />
          <Skeleton className="mt-3 h-4 w-3/4 rounded-full" />
          <Skeleton className="mt-2 h-3 w-1/2 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function SongResults({ filters, view, hasActiveFilters, emptyTitle, emptyDescription }: SongResultsProps) {
  const sentinel = useRef<HTMLDivElement>(null);
  const query = useInfiniteQuery({
    queryKey: songKeys.list(filters),
    queryFn: ({ pageParam }) => fetchSongsPage(filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => (lastPage.length === PAGE_SIZE ? pages.length : undefined),
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: '400px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (query.isPending) return <SongGridSkeleton view={view} />;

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

  const songs = query.data.pages.flat();

  if (songs.length === 0) {
    if (hasActiveFilters) {
      return (
        <StateMessage
          mood="pensativo"
          title="Não encontrei nenhum louvor com isso."
          description="Tente outra palavra ou mude os filtros de BPM e tags."
        />
      );
    }
    return (
      <StateMessage
        mood="lendo-biblia"
        title={emptyTitle ?? 'Sua biblioteca está vazia.'}
        description={emptyDescription ?? 'Que tal analisar o primeiro louvor?'}
        action={
          <Button asChild>
            <Link to="/analisar">
              <Plus className="h-5 w-5" />
              Analisar música
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div>
      {view === 'grade' ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {songs.map((song) => (
            <SongCard key={song.id} song={song} />
          ))}
        </div>
      ) : (
        <div className="grid gap-2">
          {songs.map((song) => (
            <SongListItem key={song.id} song={song} />
          ))}
        </div>
      )}
      <div ref={sentinel} aria-hidden="true" className="h-4" />
      {isFetchingNextPage && (
        <div className="flex justify-center py-6" role="status">
          <Loader2 className="h-6 w-6 animate-spin text-accent" aria-label="Carregando mais músicas" />
        </div>
      )}
      {hasNextPage && !isFetchingNextPage && (
        <div className="flex justify-center py-4">
          <Button variant="secondary" onClick={() => void fetchNextPage()}>
            Carregar mais
          </Button>
        </div>
      )}
    </div>
  );
}
