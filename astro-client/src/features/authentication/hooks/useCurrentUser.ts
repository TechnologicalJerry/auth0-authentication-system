import { useMemo } from 'react';
import { getUserInitials } from '@/lib/utils/format';
import { useAuthentication } from './useAuthentication';
import type { CurrentUserState } from '../types/auth.types';

/**
 * Derives normalized Auth0 user profile display properties cleanly from Auth0 state.
 */
export function useCurrentUser(): CurrentUserState {
  const { user, isAuthenticated, isLoading } = useAuthentication();

  return useMemo(() => {
    const displayName =
      user?.name ?? user?.nickname ?? user?.email ?? (isAuthenticated ? 'Authenticated User' : 'Guest');

    return {
      user,
      isAuthenticated,
      isLoading,
      displayName,
      initials: getUserInitials(user?.name ?? user?.nickname, user?.email ?? undefined),
      email: user?.email ?? null,
      emailVerified: Boolean(user?.emailVerified),
      picture: user?.picture ?? null,
      sub: user?.sub ?? null,
    };
  }, [user, isAuthenticated, isLoading]);
}
