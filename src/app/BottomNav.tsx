import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { NAV_ITEMS } from './navigation';

/** Navegação inferior fixa (celular), com o botão "Analisar" central em destaque. */
export function BottomNav() {
  return (
    <nav
      aria-label="Navegação principal"
      className="safe-bottom fixed inset-x-0 bottom-0 z-50 border-t border-line/80 bg-bg-elevated/95 backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid h-[var(--nav-height)] max-w-lg grid-cols-5 items-center px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          if ('primary' in item && item.primary) {
            return (
              <li key={item.to} className="flex justify-center">
                <NavLink
                  to={item.to}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    cn(
                      '-mt-7 flex flex-col items-center gap-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bright focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
                      isActive ? 'text-accent' : 'text-ink-muted',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          'flex h-[60px] w-[60px] items-center justify-center rounded-full border-4 border-bg-elevated bg-accent-gradient text-bg transition-shadow',
                          isActive ? 'shadow-glow-lg' : 'shadow-glow',
                        )}
                      >
                        <Icon className="h-7 w-7" strokeWidth={2.2} />
                      </span>
                      <span className="text-[11px] font-semibold">{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          }
          return (
            <li key={item.to} className="flex justify-center">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[52px] min-w-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    isActive ? 'text-accent' : 'text-ink-muted hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn('h-6 w-6', isActive && 'drop-shadow-[0_0_8px_rgba(200,137,77,0.7)]')} />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
