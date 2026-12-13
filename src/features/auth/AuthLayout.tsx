import type { ReactNode } from 'react';
import { Mascot, type MascotMood } from '@/components/mascot/Mascot';
import { GetSongBpmLink } from '@/components/common/GetSongBpmLink';
import { Logo } from '@/components/common/Logo';

interface AuthLayoutProps {
  mood?: MascotMood;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
}

export function AuthLayout({ mood = 'acenando', title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-5 pb-10 pt-[calc(env(safe-area-inset-top)+24px)]">
      <Logo size={32} className="mb-4 self-start sm:self-center" />
      <div className="w-full max-w-md">
        <div className="relative flex justify-center">
          <div
            aria-hidden="true"
            className="absolute top-6 h-40 w-40 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(200,137,77,0.35) 0%, transparent 70%)' }}
          />
          <Mascot mood={mood} size={150} float eager />
        </div>
        <div className="mt-4 text-center">
          <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] text-ink-muted">{subtitle}</p>}
        </div>
        <div className="mt-7 rounded-[26px] border border-line bg-surface/80 p-5 shadow-card backdrop-blur sm:p-7">
          {children}
        </div>
        <GetSongBpmLink className="mt-5" />
      </div>
    </div>
  );
}
