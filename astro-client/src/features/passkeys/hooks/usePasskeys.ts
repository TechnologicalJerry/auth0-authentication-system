import { useCallback, useEffect, useState } from 'react';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import {
  deletePasskeyCredential,
  detectWebAuthnCapabilities,
  formatPasskeyError,
  listEnrolledPasskeys,
  registerPasskeyForCurrentUser,
} from '../services/passkey.service';
import type {
  BrowserWebAuthnCapabilities,
  EnrolledPasskeyCredential,
  PasskeyCapabilityStatus,
} from '../types/passkey.types';

export function usePasskeys() {
  const { isAuthenticated, isLoading: authLoading, myAccountClient } = useAuthentication();

  const [capabilities, setCapabilities] = useState<BrowserWebAuthnCapabilities>({
    supported: true,
    platformAuthenticatorAvailable: false,
  });
  const [status, setStatus] = useState<PasskeyCapabilityStatus>('loading');
  const [passkeys, setPasskeys] = useState<EnrolledPasskeyCredential[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    void detectWebAuthnCapabilities().then(setCapabilities);
  }, []);

  const refresh = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated || !myAccountClient) {
      setStatus('unauthenticated');
      setPasskeys([]);
      return;
    }

    setStatus('loading');
    setError(null);
    try {
      const items = await listEnrolledPasskeys(myAccountClient);
      setPasskeys(items);
      setStatus('available');
    } catch (err) {
      const formatted = formatPasskeyError(err);
      setStatus(formatted.isCapabilityUnavailable ? 'unavailable' : 'error');
      setError(formatted.message);
    }
  }, [authLoading, isAuthenticated, myAccountClient]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const registerPasskey = useCallback(async () => {
    if (!myAccountClient) return false;
    setBusy(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await registerPasskeyForCurrentUser(myAccountClient);
      setSuccessMessage('Passkey registered and verified with Auth0 successfully.');
      await refresh();
      return true;
    } catch (err) {
      setError(formatPasskeyError(err).message);
      return false;
    } finally {
      setBusy(false);
    }
  }, [myAccountClient, refresh]);

  const removePasskey = useCallback(
    async (methodId: string) => {
      if (!myAccountClient) return false;
      setBusy(true);
      setError(null);
      setSuccessMessage(null);
      try {
        await deletePasskeyCredential(myAccountClient, methodId);
        setSuccessMessage('Passkey credential removed from your account.');
        await refresh();
        return true;
      } catch (err) {
        setError(formatPasskeyError(err).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [myAccountClient, refresh],
  );

  return {
    capabilities,
    status,
    passkeys,
    busy,
    error,
    successMessage,
    refresh,
    registerPasskey,
    removePasskey,
  };
}
