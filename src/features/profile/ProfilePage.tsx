import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ChevronRight, KeyRound, LogOut, Pencil, Trash2 } from 'lucide-react';
import { HighlightTitle } from '@/components/common/HighlightTitle';
import { UserAvatar } from '@/components/common/UserAvatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/features/auth/AuthProvider';
import { fetchSongStatsRows, songKeys } from '@/lib/songs';
import { formatBpm } from '@/lib/format';
import { friendlyError } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { useProfile } from './useProfile';
import { computeStats } from './stats';
import { EditProfileDialog } from './EditProfileDialog';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { DeleteAccountDialog } from './DeleteAccountDialog';

function StatCard({ label, value, hint, className }: { label: string; value: string; hint?: string; className?: string }) {
  return (
    <div className={cn('rounded-[22px] border border-line bg-surface/70 p-4', className)}>
      <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">{label}</p>
      <p className="tabular mt-1 truncate font-serif text-2xl font-semibold text-ink">{value}</p>
      {hint && <p className="truncate text-sm text-ink-muted">{hint}</p>}
    </div>
  );
}

function MenuRow({
  icon: Icon,
  label,
  onClick,
  to,
  danger,
}: {
  icon: typeof Pencil;
  label: string;
  onClick?: () => void;
  to?: string;
  danger?: boolean;
}) {
  const content = (
    <>
      <span
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-full',
          danger ? 'bg-danger/15 text-danger' : 'bg-accent/15 text-accent-bright',
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className={cn('flex-1 text-[15px] font-semibold', danger ? 'text-danger' : 'text-ink')}>{label}</span>
      <ChevronRight className="h-5 w-5 text-ink-muted" />
    </>
  );
  const className =
    'flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';
  if (to) {
    return (
      <Link to={to} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const { profile, displayName, avatarUrl, isPending: profileLoading } = useProfile();
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const statsQuery = useQuery({ queryKey: songKeys.stats, queryFn: fetchSongStatsRows });
  const stats = useMemo(() => computeStats(statsQuery.data ?? []), [statsQuery.data]);

  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl">
      <HighlightTitle before="Seu" highlight="Perfil" />

      <section className="mt-6 flex items-center gap-4 rounded-[28px] border border-line bg-card-feature p-5 shadow-card">
        <UserAvatar url={avatarUrl} name={displayName} size={84} />
        <div className="min-w-0 flex-1">
          {profileLoading ? (
            <>
              <Skeleton className="h-6 w-2/3 rounded-full" />
              <Skeleton className="mt-2 h-4 w-1/2 rounded-full" />
            </>
          ) : (
            <>
              <h2 className="truncate font-serif text-2xl font-semibold text-ink">{displayName}</h2>
              <p className="truncate text-sm text-ink-muted">{user.email}</p>
              {profile?.ministry && <p className="mt-1 truncate text-sm font-semibold text-accent-bright">{profile.ministry}</p>}
            </>
          )}
        </div>
        <Button variant="secondary" size="icon" aria-label="Editar perfil" onClick={() => setEditOpen(true)}>
          <Pencil className="h-5 w-5" />
        </Button>
      </section>

      <section className="mt-8" aria-labelledby="estatisticas">
        <h2 id="estatisticas" className="font-serif text-2xl font-semibold text-ink">
          Suas <span className="italic text-accent">estatísticas</span>
        </h2>
        {statsQuery.isPending ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-24 rounded-[22px]" />
            ))}
          </div>
        ) : statsQuery.isError ? (
          <p className="mt-4 rounded-2xl border border-line bg-surface/60 p-4 text-sm text-ink-muted">
            {friendlyError(statsQuery.error)}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <StatCard label="Músicas" value={String(stats.total)} hint={stats.total === 1 ? 'louvor salvo' : 'louvores salvos'} />
            <StatCard label="BPM médio" value={stats.averageBpm != null ? String(stats.averageBpm) : '—'} />
            <StatCard label="Faixa mais comum" value={stats.commonRange?.split(' (')[0] ?? '—'} hint={stats.commonRange?.match(/\((.*)\)/)?.[1]} />
            <StatCard
              label="Mais rápida"
              value={stats.fastest ? `${formatBpm(stats.fastest.bpm)} BPM` : '—'}
              hint={stats.fastest?.title}
            />
            <StatCard
              label="Mais lenta"
              value={stats.slowest ? `${formatBpm(stats.slowest.bpm)} BPM` : '—'}
              hint={stats.slowest?.title}
              className="col-span-2"
            />
          </div>
        )}
      </section>

      <section className="mt-8 rounded-[28px] border border-line bg-surface/60 p-2" aria-label="Opções da conta">
        <MenuRow icon={Pencil} label="Editar perfil" onClick={() => setEditOpen(true)} />
        <MenuRow icon={KeyRound} label="Trocar senha" onClick={() => setPasswordOpen(true)} />
        <MenuRow icon={BookOpen} label="Como funciona" to="/como-funciona" />
      </section>

      <div className="mt-6 grid gap-3">
        <Button
          variant="secondary"
          size="lg"
          disabled={signingOut}
          onClick={async () => {
            setSigningOut(true);
            await signOut();
          }}
        >
          <LogOut className="h-5 w-5" />
          Sair
        </Button>
        <Button variant="ghost" className="text-danger hover:bg-danger/10" onClick={() => setDeleteOpen(true)}>
          <Trash2 className="h-4 w-4" />
          Excluir minha conta
        </Button>
      </div>

      <p className="mt-8 text-center text-xs text-ink-muted">BPM Louvor · versão {__APP_VERSION__}</p>

      <EditProfileDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        userId={user.id}
        profile={profile}
        displayName={displayName}
      />
      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} email={user.email ?? ''} />
      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </div>
  );
}
