import { useContext } from 'react';
import { AuthorizationContext } from '@/features/authorization/context/authorization-context';
import type { AuthorizationContextValue } from '@/features/authorization/types/authorization.types';

/**
 * Primary hook for consuming roles, granular permissions, backend RBAC user state,
 * and route/component access evaluators.
 */
export function useAuthorization(): AuthorizationContextValue {
  return useContext(AuthorizationContext);
}
