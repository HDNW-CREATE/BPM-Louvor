import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, ChevronRight, Play, Search } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { UserAvatar } from '@/components/common/UserAvatar';
import { BpmRangeChips } from '@/components/common/BpmRangeChips';
import { StateMessage } from '@/components/common/StateMessage';
import { Mascot } from '@/components/mascot/Mascot';
import { SongCard } from '@/components/song/SongCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useProfile } from '@/features/profile/useProfile';
import { countSongs, fetchSongsPreview, songKeys } from '@/lib/songs';
import { firstName } from '@/lib/format';
import { friendlyError } from '@/lib/errors';
import type { Song } from '@/types/song';

function Carousel({
  title,
  link,
  songs,
  loading,
  error,
  emptyText,
}: {
  title: ReactNode;
  link: string;
  songs: Song[] | undefined;
  loading: boolean;
  error: unknown;
  emptyText: string;
}) {
  return (
    <section className="mt-9">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="min-w-0 font-serif text-2xl font-semibold text-ink">{title}</h2>
        <Link
          to={link}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-sm font-semibold text-accent hover:text-accent-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Ver tudo <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      {loading ? (
        <div className="scroll-x -mx-4 gap-4 px-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="w-[46%] shrink-0 sm:w-[200px]">
              <Skeleton className="aspect-square rounded-[22px]" />
              <Skeleton className="mt-3 h-4 w-3/4 rounded-full" />
              <Skeleton className="mt-2 h-3 w-1/2 rounded-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <p className="rounded-2xl border border-line bg-surface/60 p-4 text-sm text-ink-muted">{friendlyError(error)}</p>
      ) : !songs || songs.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-muted">{emptyText}</p>
      ) : (
        <div className="scroll-x -mx-4 gap-4 px-4 pb-2">
          {songs.map((song) => (
            <SongCard key={song.id} song={song} compact className="w-[46%] shrink-0 sm:w-[200px]" />
          ))}
        </div>
      )}
    </section>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { displayName, avatarUrl } = useProfile();
  const [rangeId, setRangeId] = useState('todas');
  const [search, setSearch] = useState('');

  const total = useQuery({ queryKey: [...songKeys.all, 'count'], queryFn: countSongs });
  const recent = useQuery({
    queryKey: songKeys.recent(rangeId),
    queryFn: () => fetchSongsPreview({ rangeId, sort: 'recentes' }, 12),
  });
  const favorites = useQuery({
    queryKey: songKeys.favorites(rangeId),
    queryFn: () => fetchSongsPreview({ rangeId, sort: 'recentes', favoritesOnly: true }, 12),
  });

  const name = firstName(displayName);
  const libraryEmpty = total.data === 0;

  return (
    <div>
      <header className="flex items-center justify-between gap-3 lg:hidden">
        <Logo size={38} />
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Notificações (em breve)"
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Bell className="h-6 w-6" />
            <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          </button>
          <Link to="/perfil" aria-label="Abrir perfil" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <UserAvatar url={avatarUrl} name={displayName} size={44} />
          </Link>
        </div>
      </header>

      <section className="mt-7 flex items-end justify-between gap-2 lg:mt-0">
        <div className="min-w-0">
          <h1 className="font-serif text-[2.35rem] font-semibold leading-[1.08] text-ink sm:text-5xl">
            Paz
            {name ? (
              <>
                , <span className="italic text-accent">{name}</span>
              </>
            ) : null}
            !
          </h1>
          <p className="mt-2 text-[15px] text-ink-muted">Que louvor vamos analisar hoje? 🎶</p>
        </div>
        <Mascot mood="acenando" size={96} float className="-mb-2 shrink-0" />
      </section>

      <form
        className="relative mt-6"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const q = search.trim();
          navigate(q ? `/biblioteca?q=${encodeURIComponent(q)}` : '/biblioteca');
        }}
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
        <label htmlFor="busca-home" className="sr-only">
          Buscar louvor por título ou artista
        </label>
        <Input
          id="busca-home"
          type="search"
          enterKeyHint="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por título ou artista"
          className="h-14 rounded-full pl-12"
        />
      </form>

      <div className="mt-5">
        <BpmRangeChips value={rangeId} onChange={setRangeId} />
      </div>

      <Link
        to="/analisar"
        className="group relative mt-6 flex items-center gap-4 overflow-hidden rounded-[28px] border border-accent/30 bg-card-feature p-5 shadow-glow transition-shadow hover:shadow-glow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:p-7"
      >
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-10 h-48 w-48 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(200,137,77,0.35) 0%, transparent 70%)' }}
        />
        <div className="relative min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-bright">Novo</p>
          <h2 className="mt-1 font-serif text-[1.75rem] font-semibold leading-tight text-ink sm:text-3xl">
            Analisar nova <span className="italic text-accent">música</span>
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">Envie o arquivo e descubra o BPM em segundos.</p>
          <span className="mt-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-glow transition-transform group-hover:scale-105">
            <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
          </span>
        </div>
        <Mascot mood="principal" size={120} float className="relative shrink-0" />
      </Link>

      {libraryEmpty ? (
        <StateMessage
          className="mt-6"
          mood="lendo-biblia"
          title="Sua biblioteca está vazia."
          description="Que tal analisar o primeiro louvor?"
          action={
            <Button asChild>
              <Link to="/analisar">Analisar o primeiro louvor</Link>
            </Button>
          }
        />
      ) : (
        <>
          <Carousel
            title={
              <>
                Adicionadas <span className="italic text-accent">recentemente</span>
              </>
            }
            link="/biblioteca"
            songs={recent.data}
            loading={recent.isPending}
            error={recent.error}
            emptyText="Nenhum louvor nessa faixa de BPM ainda."
          />
          <Carousel
            title={
              <>
                Suas <span className="italic text-accent">favoritas</span>
              </>
            }
            link="/biblioteca?aba=favoritas"
            songs={favorites.data}
            loading={favorites.isPending}
            error={favorites.error}
            emptyText="Toque no coração de um louvor para ele aparecer aqui."
          />
        </>
      )}
    </div>
  );
}
