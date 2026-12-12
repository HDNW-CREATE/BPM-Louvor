import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { HighlightTitle } from '@/components/common/HighlightTitle';
import { BpmRangeChips } from '@/components/common/BpmRangeChips';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { keyLabel } from '@/lib/constants';
import { safeStorage, STORAGE_KEYS } from '@/lib/storage';
import { cn } from '@/lib/utils';
import type { SongFilters, SongSort } from '@/types/song';
import { SongResults, type LibraryView } from './SongResults';
import { FiltersDialog, EMPTY_ADVANCED, type AdvancedFilters } from './FiltersDialog';
import { TagsView } from './TagsView';

const SORT_OPTIONS: { value: SongSort; label: string }[] = [
  { value: 'recentes', label: 'Mais recentes' },
  { value: 'bpm-asc', label: 'BPM (menor → maior)' },
  { value: 'bpm-desc', label: 'BPM (maior → menor)' },
  { value: 'titulo', label: 'Título A–Z' },
  { value: 'artista', label: 'Artista' },
];

type TabId = 'musicas' | 'favoritas' | 'tags';

export function LibraryPage() {
  const [params, setParams] = useSearchParams();
  const tab = (['musicas', 'favoritas', 'tags'] as const).includes(params.get('aba') as TabId)
    ? (params.get('aba') as TabId)
    : 'musicas';
  const rangeId = params.get('faixa') ?? 'todas';
  const search = params.get('q') ?? '';
  const selectedTag = params.get('tag');

  const [searchOpen, setSearchOpen] = useState(search.length > 0);
  const [searchDraft, setSearchDraft] = useState(search);
  const debouncedSearch = useDebouncedValue(searchDraft, 300);
  const [sort, setSort] = useState<SongSort>('recentes');
  const [advanced, setAdvanced] = useState<AdvancedFilters>(EMPTY_ADVANCED);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [view, setViewState] = useState<LibraryView>(() =>
    safeStorage.get(STORAGE_KEYS.libraryView) === 'lista' ? 'lista' : 'grade',
  );

  const setView = (v: LibraryView) => {
    setViewState(v);
    safeStorage.set(STORAGE_KEYS.libraryView, v);
  };

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (
            value === null ||
            value === '' ||
            (key === 'faixa' && value === 'todas') ||
            (key === 'aba' && value === 'musicas')
          ) {
            next.delete(key);
          } else {
            next.set(key, value);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // Mantém a busca na URL (a Home abre a Biblioteca já filtrada por ?q=)
  const effectiveSearch = debouncedSearch.trim();
  const searchSettled = debouncedSearch === searchDraft;
  useEffect(() => {
    if (!searchSettled || search === effectiveSearch) return;
    updateParam('q', effectiveSearch || null);
  }, [searchSettled, search, effectiveSearch, updateParam]);

  const filters: SongFilters = useMemo(
    () => ({
      search: effectiveSearch,
      rangeId: advanced.customRange ? 'todas' : rangeId,
      customRange: advanced.customRange,
      tags: advanced.tags,
      musicalKey: advanced.musicalKey,
      sort,
      favoritesOnly: tab === 'favoritas',
    }),
    [effectiveSearch, rangeId, advanced, sort, tab],
  );

  const advancedCount =
    (advanced.customRange ? 1 : 0) + advanced.tags.length + (advanced.musicalKey ? 1 : 0);
  const hasActiveFilters = Boolean(effectiveSearch) || rangeId !== 'todas' || advancedCount > 0;

  return (
    <div>
      <header className="flex items-start justify-between gap-3">
        <div>
          <HighlightTitle before="Sua" highlight="Biblioteca" />
          <p className="mt-2 text-[15px] text-ink-muted">Todos os seus louvores, organizados por andamento.</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            variant="secondary"
            size="icon"
            aria-label={searchOpen ? 'Fechar busca' : 'Buscar'}
            aria-expanded={searchOpen}
            onClick={() => {
              if (searchOpen) {
                setSearchDraft('');
                updateParam('q', null);
              }
              setSearchOpen((v) => !v);
            }}
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </Button>
          <Button asChild size="icon" aria-label="Analisar nova música">
            <Link to="/analisar">
              <Plus className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </header>

      {searchOpen && (
        <div className="relative mt-5">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
          <label htmlFor="busca-biblioteca" className="sr-only">
            Buscar por título ou artista
          </label>
          <Input
            id="busca-biblioteca"
            type="search"
            autoFocus
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Buscar por título ou artista"
            className="pl-12"
          />
        </div>
      )}

      <Tabs value={tab} onValueChange={(v) => updateParam('aba', v)} className="mt-6">
        <TabsList aria-label="Seções da biblioteca">
          <TabsTrigger value="musicas">Músicas</TabsTrigger>
          <TabsTrigger value="favoritas">Favoritas</TabsTrigger>
          <TabsTrigger value="tags">Por tag</TabsTrigger>
        </TabsList>

        {/* "Por tag" é um índice de todas as tags: filtros de lista não se aplicam lá */}
        {tab !== 'tags' && (
          <>
            <div className="mt-5">
              <BpmRangeChips
                value={advanced.customRange ? '' : rangeId}
                onChange={(id) => {
                  if (advanced.customRange) setAdvanced((a) => ({ ...a, customRange: null }));
                  updateParam('faixa', id);
                }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                variant={advancedCount > 0 ? 'default' : 'secondary'}
                size="sm"
                onClick={() => setFiltersOpen(true)}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filtros{advancedCount > 0 ? ` (${advancedCount})` : ''}
              </Button>
              <div className="min-w-[170px] flex-1 sm:max-w-[240px]">
                <label htmlFor="ordenar" className="sr-only">
                  Ordenar por
                </label>
                <NativeSelect id="ordenar" value={sort} onChange={(e) => setSort(e.target.value as SongSort)} className="h-11 text-sm">
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="ml-auto flex rounded-full border border-line bg-surface p-1" role="group" aria-label="Visualização">
                <button
                  type="button"
                  aria-label="Ver em grade"
                  aria-pressed={view === 'grade'}
                  onClick={() => setView('grade')}
                  className={cn(
                    'flex h-9 w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    view === 'grade' ? 'bg-accent text-accent-foreground' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  <LayoutGrid className="h-[18px] w-[18px]" />
                </button>
                <button
                  type="button"
                  aria-label="Ver em lista"
                  aria-pressed={view === 'lista'}
                  onClick={() => setView('lista')}
                  className={cn(
                    'flex h-9 w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    view === 'lista' ? 'bg-accent text-accent-foreground' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  <List className="h-[18px] w-[18px]" />
                </button>
              </div>
            </div>

            {advancedCount > 0 && (
              <p className="mt-3 text-sm text-ink-muted">
                {[
                  advanced.customRange && `${advanced.customRange[0]}–${advanced.customRange[1]} BPM`,
                  advanced.tags.length > 0 && `Tags: ${advanced.tags.join(', ')}`,
                  advanced.musicalKey && `Tom: ${keyLabel(advanced.musicalKey)}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                <button
                  type="button"
                  className="ml-2 inline-flex min-h-11 items-center font-semibold text-accent hover:text-accent-bright"
                  onClick={() => setAdvanced(EMPTY_ADVANCED)}
                >
                  Limpar
                </button>
              </p>
            )}
          </>
        )}

        <TabsContent value="musicas">
          <SongResults filters={filters} view={view} hasActiveFilters={hasActiveFilters} />
        </TabsContent>
        <TabsContent value="favoritas">
          <SongResults
            filters={filters}
            view={view}
            hasActiveFilters={hasActiveFilters}
            emptyTitle="Nenhuma favorita ainda"
            emptyDescription="Toque no coração de um louvor para ele aparecer aqui."
          />
        </TabsContent>
        <TabsContent value="tags">
          <TagsView
            selected={selectedTag}
            onSelect={(t) => updateParam('tag', t)}
            view={view}
            baseFilters={{ ...filters, tags: advanced.tags }}
          />
        </TabsContent>
      </Tabs>

      <FiltersDialog open={filtersOpen} onOpenChange={setFiltersOpen} value={advanced} onApply={setAdvanced} />
    </div>
  );
}
