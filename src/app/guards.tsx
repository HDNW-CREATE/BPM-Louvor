import { useEffect, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { safeStorage, STORAGE_KEYS } from '@/lib/storage';
import { Splash } from './Splash';

export function hasSeenOnboarding(): boolean {
  return safeStorage.get(STORAGE_KEYS.onboardingSeen) === '1';
}

/** Mostra o onboarding no primeiro acesso. */
export function OnboardingGate({ children }: { children: ReactNode }) {
  const location = useLocation();
  if (!hasSeenOnboarding()) {
    return <Navigate to="/boas-vindas" replace state={{ from: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}

/** Rotas protegidas: sem sessão, vai para o login. */
export function RequireAuth() {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (!session) {
    return <Navigate to="/entrar" replace state={{ from: location.pathname + location.search }} />;
  }
  return (
    <OnboardingGate>
      <Outlet />
    </OnboardingGate>
  );
}

/** Login/cadastro: quem já está logado vai direto para o app. */
export function RedirectIfAuthenticated() {
  const { session, loading, recovering } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (session && !recovering) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/entrar' ? from : '/'} replace />;
  }
  return (
    <OnboardingGate>
      <Outlet />
    </OnboardingGate>
  );
}

/** Quando o Supabase avisa que o usuário veio do link de recuperação, abre a tela de nova senha. */
export function AuthEvents() {
  const { recovering } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (recovering && location.pathname !== '/redefinir-senha') navigate('/redefinir-senha', { replace: true });
  }, [recovering, location.pathname, navigate]);
  return null;
}
