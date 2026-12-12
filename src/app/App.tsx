import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { PlayerProvider } from '@/features/player/PlayerProvider';
import { Toaster } from '@/components/ui/toaster';
import { OfflineBanner } from '@/components/common/OfflineBanner';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isNetworkError } from '@/lib/errors';
import { SetupRequiredPage } from '@/features/misc/SetupRequiredPage';
import { NotFoundPage } from '@/features/misc/NotFoundPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { HomePage } from '@/features/home/HomePage';
import { AppLayout } from './AppLayout';
import { ErrorBoundary } from './ErrorBoundary';
import { AuthEvents, RedirectIfAuthenticated, RequireAuth } from './guards';
import { Splash } from './Splash';
import { PageFallback } from './PageFallback';

// Telas mais pesadas (áudio, waveform) carregam sob demanda
const LibraryPage = lazy(() => import('@/features/library/LibraryPage').then((m) => ({ default: m.LibraryPage })));
const AnalyzePage = lazy(() => import('@/features/analyze/AnalyzePage').then((m) => ({ default: m.AnalyzePage })));
const SongDetailPage = lazy(() =>
  import('@/features/song-detail/SongDetailPage').then((m) => ({ default: m.SongDetailPage })),
);
const MetronomePage = lazy(() => import('@/features/metronome/MetronomePage').then((m) => ({ default: m.MetronomePage })));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const HowItWorksPage = lazy(() => import('@/features/profile/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => isNetworkError(error) && failureCount < 2,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
});

function lazyPage(element: React.ReactNode) {
  return <Suspense fallback={<PageFallback />}>{element}</Suspense>;
}

export function App() {
  if (!isSupabaseConfigured) return <SetupRequiredPage />;

  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <PlayerProvider>
              <BrowserRouter>
                <AuthEvents />
                <OfflineBanner />
                <Suspense fallback={<Splash />}>
                  <Routes>
                    <Route path="/boas-vindas" element={<OnboardingPage />} />
                    <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
                    <Route element={<RedirectIfAuthenticated />}>
                      <Route path="/entrar" element={<LoginPage />} />
                      <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
                    </Route>
                    <Route element={<RequireAuth />}>
                      <Route element={<AppLayout />}>
                        <Route index element={<HomePage />} />
                        <Route path="biblioteca" element={lazyPage(<LibraryPage />)} />
                        <Route path="analisar" element={lazyPage(<AnalyzePage />)} />
                        <Route path="metronomo" element={lazyPage(<MetronomePage />)} />
                        <Route path="perfil" element={lazyPage(<ProfilePage />)} />
                        <Route path="como-funciona" element={lazyPage(<HowItWorksPage />)} />
                        <Route path="musica/:id" element={lazyPage(<SongDetailPage />)} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Route>
                    </Route>
                  </Routes>
                </Suspense>
                <Toaster />
              </BrowserRouter>
            </PlayerProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
