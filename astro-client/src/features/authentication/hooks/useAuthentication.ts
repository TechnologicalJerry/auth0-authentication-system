import { useContext } from 'react';
import { AppAuthContext } from '../context/auth-context';
import type { AppAuthContextValue } from '../types/auth.types';

/**
 * Reusable hook exposing Auth0-managed authentication state,
 * Universal Login/Signup redirects, Logout, and silent token acquisition.
 */
export function useAuthentication(): AppAuthContextValue {
  return useContext(AppAuthContext);
}
