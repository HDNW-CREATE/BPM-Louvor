import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/input';
import { MAJOR_KEYS, MINOR_KEYS, SUGGESTED_TAGS } from '@/lib/constants';
import { fetchSongStatsRows, songKeys } from '@/lib/songs';

export interface AdvancedFilters {
  customRange: [number, number] | null;
  tags: string[];
  musicalKey: string | null;
}

export const EMPTY_ADVANCED: AdvancedFilters = { customRange: null, tags: [], musicalKey: null };

const SLIDER_MIN = 40;
const SLIDER_MAX = 220;

interface FiltersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: AdvancedFilters;
  onApply: (value: AdvancedFilters) => void;
}

export function FiltersDialog({ open, onOpenChange, value, onApply }: FiltersDialogProps) {
  const [draft, setDraft] = useState<AdvancedFilters>(value);
  const [rangeOn, setRangeOn] = useState(Boolean(value.customRange));
  const [range, setRange] = useState<[number, number]>(value.customRange ?? [120, 130]);

  useEffect(() => {
    if (!open) return;
    setDraft(value);
    setRangeOn(Boolean(value.customRange));
    setRange(value.customRange ?? [120, 130]);
  }, [open, value]);

  const { data: rows } = useQuery({ queryKey: songKeys.stats, queryFn: fetchSongStatsRows, enabled: open });
  const allTags = useMemo(() => {
    const set = new Set<string>(SUGGESTED_TAGS);
    rows?.forEach((r) => r.tags.forEach((t) => set.add(t)));
    draft.tags.forEach((t) => set.add(t));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [rows, draft.tags]);

  const toggleTag = (tag: string) =>
    setDraft((d) => ({
      ...d,
      tags: d.tags.includes(tag) ? d.tags.filter((t) => t !== tag) : [...d.tags, tag],
    }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Filtros</DialogTitle>
          <DialogDescription>Encontre o louvor no andamento certo.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-6">
          <section>
            <div className="flex items-center justify-between">
              <Label className="mb-0">Faixa personalizada de BPM</Label>
              <Chip active={rangeOn} onClick={() => setRangeOn((v) => !v)}>
                {rangeOn ? 'Ligada' : 'Desligada'}
              </Chip>
            </div>
            <div className={rangeOn ? '' : 'pointer-events-none opacity-40'} aria-disabled={!rangeOn}>
              <p className="tabular mt-3 text-center font-serif text-3xl font-semibold text-ink">
                {range[0]} <span className="text-ink-muted">–</span> {range[1]}
                <span className="ml-1 font-sans text-sm font-semibold text-ink-muted">BPM</span>
              </p>
              <Slider
                className="mt-2"
                min={SLIDER_MIN}
                max={SLIDER_MAX}
                step={1}
                minStepsBetweenThumbs={1}
                value={range}
                onValueChange={(v) => setRange([v[0], v[1]] as [number, number])}
                thumbLabels={['BPM mínimo', 'BPM máximo']}
                disabled={!rangeOn}
              />
              <div className="flex justify-between text-xs text-ink-muted">
                <span>{SLIDER_MIN}</span>
                <span>{SLIDER_MAX}</span>
              </div>
            </div>
          </section>

          <section>
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <Chip key={tag} active={draft.tags.includes(tag)} onClick={() => toggleTag(tag)}>
                  {tag}
                </Chip>
              ))}
            </div>
          </section>

          <section>
            <Label htmlFor="filtro-tom">Tom</Label>
            <NativeSelect
              id="filtro-tom"
              value={draft.musicalKey ?? ''}
              onChange={(e) => setDraft((d) => ({ ...d, musicalKey: e.target.value || null }))}
            >
              <option value="">Todos os tons</option>
              <optgroup label="Maior">
                {MAJOR_KEYS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Menor">
                {MINOR_KEYS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </optgroup>
            </NativeSelect>
          </section>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => {
              onApply(EMPTY_ADVANCED);
              onOpenChange(false);
            }}
          >
            Limpar filtros
          </Button>
          <Button
            onClick={() => {
              onApply({ ...draft, customRange: rangeOn ? range : null });
              onOpenChange(false);
            }}
          >
            Aplicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
