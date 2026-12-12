import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MAX_TAG_LENGTH, MAX_TAGS, SUGGESTED_TAGS } from '@/lib/constants';
import { fetchSongStatsRows, songKeys } from '@/lib/songs';

interface TagInputProps {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
}

function normalizeTag(tag: string): string {
  const t = tag.trim().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH);
  return t ? t.charAt(0).toLocaleUpperCase('pt-BR') + t.slice(1) : '';
}

const tagKey = (tag: string) => tag.toLocaleLowerCase('pt-BR');

export function TagInput({ id, value, onChange }: TagInputProps) {
  const [draft, setDraft] = useState('');
  const { data: rows } = useQuery({
    queryKey: songKeys.stats,
    queryFn: fetchSongStatsRows,
    staleTime: 60_000,
  });

  /** Uma grafia por tag (sem diferenciar maiúsculas); a que já está na biblioteca vence. */
  const known = useMemo(() => {
    const byKey = new Map<string, string>();
    SUGGESTED_TAGS.forEach((t) => byKey.set(tagKey(t), t));
    rows?.forEach((r) => r.tags.forEach((t) => byKey.set(tagKey(t), t)));
    return byKey;
  }, [rows]);

  const suggestions = useMemo(() => {
    const chosen = new Set(value.map(tagKey));
    return [...known.entries()].filter(([key]) => !chosen.has(key)).map(([, tag]) => tag);
  }, [known, value]);

  const add = (raw: string) => {
    const typed = normalizeTag(raw);
    if (!typed || value.length >= MAX_TAGS) return;
    const key = tagKey(typed);
    if (value.some((v) => tagKey(v) === key)) return;
    // Reaproveita a grafia que já existe, para o filtro por tag continuar encontrando tudo.
    onChange([...value, known.get(key) ?? typed]);
  };

  const remove = (tag: string) => onChange(value.filter((t) => t !== tag));

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Tags escolhidas">
          {value.map((tag) => (
            <li key={tag}>
              <Chip active onClick={() => remove(tag)} aria-label={`Remover tag ${tag}`}>
                {tag}
                <X className="h-4 w-4" />
              </Chip>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          maxLength={MAX_TAG_LENGTH}
          placeholder="Criar nova tag"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add(draft);
              setDraft('');
            }
          }}
          disabled={value.length >= MAX_TAGS}
        />
        <Button
          variant="secondary"
          size="icon"
          aria-label="Adicionar tag"
          className="h-12 w-12 shrink-0"
          disabled={!draft.trim() || value.length >= MAX_TAGS}
          onClick={() => {
            add(draft);
            setDraft('');
          }}
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>
      {suggestions.length > 0 && value.length < MAX_TAGS && (
        <div className="flex flex-wrap gap-2" aria-label="Sugestões de tags">
          {suggestions.slice(0, 14).map((tag) => (
            <Chip key={tag} onClick={() => add(tag)}>
              <Plus className="h-3.5 w-3.5" />
              {tag}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
