import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthProvider';
import { fetchProfile, profileKeys } from '@/lib/profile';

export function useProfile() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: profileKeys.detail(user?.id ?? 'anon'),
    queryFn: () => fetchProfile(user!.id),
    enabled: Boolean(user),
    staleTime: 5 * 60 * 1000,
  });

  const metaName = (user?.user_metadata?.display_name as string | undefined) ?? '';
  const displayName = query.data?.display_name || metaName || user?.email?.split('@')[0] || '';

  return {
    ...query,
    profile: query.data ?? null,
    displayName,
    avatarUrl: query.data?.avatar_url ?? null,
  };
}
