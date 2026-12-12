import { NavLink, Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/common/Logo';
import { Mascot } from '@/components/mascot/Mascot';
import { NAV_ITEMS } from './navigation';

/** Barra lateral (desktop ≥ 1024px). */
export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-line/70 bg-bg-elevated/80 px-5 py-7 backdrop-blur lg:flex">
      <Link to="/" className="rounded-xl px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        <Logo size={40} />
      </Link>
      <nav aria-label="Navegação principal" className="mt-10">
        <ul className="grid gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const primary = 'primary' in item && item.primary;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-12 items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                      primary
                        ? isActive
                          ? 'bg-accent text-accent-foreground shadow-glow'
                          : 'bg-accent/15 text-accent-bright hover:bg-accent/25'
                        : isActive
                          ? 'bg-surface-2 text-accent'
                          : 'text-ink-muted hover:bg-surface hover:text-ink',
                    )
                  }
                >
                  <Icon className="h-5 w-5" />
                  {primary ? 'Analisar música' : item.label}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto rounded-3xl border border-line bg-card-feature p-4 text-center">
        <Mascot mood="lendo-biblia" size={96} className="mx-auto" />
        <p className="mt-2 text-sm text-ink-muted">
          “Cantai ao Senhor um cântico novo.”
          <span className="mt-1 block text-xs text-ink-muted/80">Salmos 96:1</span>
        </p>
      </div>
    </aside>
  );
}
