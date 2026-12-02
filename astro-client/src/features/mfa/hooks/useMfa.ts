import { useCallback, useEffect, useState } from 'react';
import type {
  AuthenticationMethod,
  EnrollmentChallengeOptions,
  EnrollmentVerifyOptions,
  Factor,
} from '@auth0/auth0-react';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import {
  confirmSelfServiceMfaEnrollment,
  fetchMfaOverview,
  formatMfaErrorMessage,
  initiateSelfServiceMfaEnrollment,
  removeMfaMethod,
} from '../services/mfa.service';
import type { ActiveMfaEnrollment, MfaCapabilityStatus } from '../types/mfa.types';

export function useMfa() {
  const { isAuthenticated, isLoading: authLoading, myAccountClient } = useAuthentication();

  const [status, setStatus] = useState<MfaCapabilityStatus>('loading');
  const [factors, setFactors] = useState<Factor[]>([]);
  const [methods, setMethods] = useState<AuthenticationMethod[]>([]);
  const [activeEnrollment, setActiveEnrollment] = useState<ActiveMfaEnrollment | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated || !myAccountClient) {
      setStatus('unauthenticated');
      setFactors([]);
      setMethods([]);
      return;
    }

    setStatus('loading');
    setError(null);
    try {
      const overview = await fetchMfaOverview(myAccountClient);
      setFactors(overview.factors);
      setMethods(overview.methods.filter((m) => m.type !== 'password' && m.type !== 'passkey'));
      setStatus('available');
    } catch (err) {
      const formatted = formatMfaErrorMessage(err);
      setStatus(formatted.isCapabilityUnavailable ? 'unavailable' : 'error');
      setError(formatted.message);
    }
  }, [authLoading, isAuthenticated, myAccountClient]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const startEnrollment = useCallback(
    async (options: EnrollmentChallengeOptions) => {
      if (!myAccountClient) return null;
      setBusy(true);
      setError(null);
      setSuccessMessage(null);
      try {
        const challenge = await initiateSelfServiceMfaEnrollment(myAccountClient, options);
        setActiveEnrollment(challenge);
        return challenge;
      } catch (err) {
        setError(formatMfaErrorMessage(err).message);
        return null;
      } finally {
        setBusy(false);
      }
    },
    [myAccountClient],
  );

  const confirmEnrollment = useCallback(
    async (options: EnrollmentVerifyOptions) => {
      if (!myAccountClient) return false;
      setBusy(true);
      setError(null);
      try {
        await confirmSelfServiceMfaEnrollment(myAccountClient, options);
        setActiveEnrollment(null);
        setSuccessMessage('MFA factor confirmed and enrolled successfully.');
        await refresh();
        return true;
      } catch (err) {
        setError(formatMfaErrorMessage(err).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [myAccountClient, refresh],
  );

  const cancelEnrollment = useCallback(() => {
    setActiveEnrollment(null);
    setError(null);
  }, []);

  const deleteMethod = useCallback(
    async (methodId: string) => {
      if (!myAccountClient) return false;
      setBusy(true);
      setError(null);
      setSuccessMessage(null);
      try {
        await removeMfaMethod(myAccountClient, methodId);
        setSuccessMessage('Authentication factor removed.');
        await refresh();
        return true;
      } catch (err) {
        setError(formatMfaErrorMessage(err).message);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [myAccountClient, refresh],
  );

  return {
    status,
    factors,
    methods,
    activeEnrollment,
    busy,
    error,
    successMessage,
    refresh,
    startEnrollment,
    confirmEnrollment,
    cancelEnrollment,
    deleteMethod,
    clearMessages: () => {
      setError(null);
      setSuccessMessage(null);
    },
  };
}
