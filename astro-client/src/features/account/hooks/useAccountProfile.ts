import { useCallback, useEffect, useState } from 'react';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import type { ApplicationUser, UpdateUserProfilePayload } from '@/types/user.types';
import {
  fetchBackendProfile,
  parseApiFailure,
  updateBackendProfile,
} from '../services/account.service';
import type { ContractSyncState } from '../types/account.types';

export function useAccountProfile() {
  const { isAuthenticated, isLoading: authLoading } = useAuthentication();

  const [backendUser, setBackendUser] = useState<ApplicationUser | null>(null);
  const [syncState, setSyncState] = useState<ContractSyncState>('idle');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setSyncState('idle');
      setBackendUser(null);
      return;
    }

    setSyncState('loading');
    setError(null);
    try {
      const profile = await fetchBackendProfile();
      setBackendUser(profile);
      setSyncState('available');
    } catch (err) {
      const parsed = parseApiFailure(err);
      setSyncState(parsed.isMissingEndpoint ? 'endpoint_unavailable' : 'error');
      setError(parsed.message);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const saveProfile = useCallback(async (payload: UpdateUserProfilePayload) => {
    setSaving(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const updated = await updateBackendProfile(payload);
      setBackendUser(updated);
      setSyncState('available');
      setSuccessMessage('Profile updated and persisted successfully.');
      return true;
    } catch (err) {
      const parsed = parseApiFailure(err);
      setError(parsed.message);
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  return {
    backendUser,
    syncState,
    saving,
    error,
    successMessage,
    loadProfile,
    saveProfile,
    clearMessages: () => {
      setError(null);
      setSuccessMessage(null);
    },
  };
}
