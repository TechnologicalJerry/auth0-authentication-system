import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MailCheck, RefreshCw, Send } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import {
  fetchBackendProfile,
  parseApiFailure,
  triggerVerificationEmailResend,
} from '../services/account.service';

export function EmailVerificationView() {
  const { isAuthenticated, isLoading: authLoading, getAccessTokenSilently } = useAuthentication();
  const { email, emailVerified: oidcEmailVerified } = useCurrentUser();

  const [backendEmailVerified, setBackendEmailVerified] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [linkWarning, setLinkWarning] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const success = params.get('success');
    const error = params.get('error');

    if (error || code === 'expired' || success === 'false') {
      setLinkWarning(
        'Your email verification link may have expired or is invalid. Request a new verification email or refresh your status below.',
      );
    } else if (success === 'true') {
      setStatusMessage('Email verification callback completed. Recheck status below to confirm.');
    }
  }, []);

  if (!authLoading && !isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <MailCheck className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Sign in to Check Email Verification
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Authenticate via Auth0 Universal Login to inspect and refresh your verification status.
          </p>
        </div>
        <div className="flex justify-center">
          <LoginButton returnTo={APP_ROUTES.ACCOUNT_VERIFY_EMAIL} />
        </div>
      </div>
    );
  }

  const effectiveVerified = backendEmailVerified ?? oidcEmailVerified;

  const handleRecheckStatus = async () => {
    setChecking(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      // Bypass in-memory token cache to request fresh Auth0 claims when session permits
      await getAccessTokenSilently({ cacheMode: 'off' });
      try {
        const user = await fetchBackendProfile();
        setBackendEmailVerified(user.emailVerified);
        setStatusMessage(
          user.emailVerified
            ? 'Verified status confirmed from backend and Auth0.'
            : 'Backend still reports email as unverified.',
        );
      } catch (apiErr) {
        const parsed = parseApiFailure(apiErr);
        setStatusMessage(
          `Auth0 silent check finished (${oidcEmailVerified ? 'verified' : 'unverified'}). Backend profile recheck note: ${parsed.message}`,
        );
      }
    } catch {
      setErrorMessage('Could not refresh verification claims. Please sign in again.');
    } finally {
      setChecking(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const result = await triggerVerificationEmailResend();
      if (result.dispatched) {
        setStatusMessage('Verification email requested successfully. Check your inbox.');
      } else {
        setErrorMessage('Verification email could not be dispatched at this time.');
      }
    } catch (err) {
      const parsed = parseApiFailure(err);
      if (parsed.isMissingEndpoint) {
        setErrorMessage(
          'Resend verification endpoint (POST /api/v1/auth/verify-email/resend) is not exposed on the backend yet. For security, Auth0 Management API operations are never executed from the browser.',
        );
      } else if (parsed.isRateLimited) {
        setErrorMessage(parsed.message);
      } else {
        setErrorMessage(parsed.message);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-6">
      {linkWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{linkWarning}</p>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{errorMessage}</p>
          </div>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{statusMessage}</p>
          </div>
        </div>
      )}

      <div className={getCardClasses(true, 'space-y-5')}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Email Address Verification
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Primary email: <strong className="text-slate-900 dark:text-slate-200">{email ?? 'Not provided'}</strong>
            </p>
          </div>

          <span className={getBadgeClasses(effectiveVerified ? 'success' : 'warning')}>
            {effectiveVerified ? 'Verified' : 'Verification Required'}
          </span>
        </div>

        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {effectiveVerified
            ? 'Your email address is verified. Sensitive account recovery and MFA enrollment flows can trust this address.'
            : 'Please verify your email address using the link sent by Auth0. Once verified, click "Recheck Status" or sign in again to refresh your claims.'}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {!effectiveVerified && (
            <button
              type="button"
              disabled={resending}
              onClick={() => void handleResendVerification()}
              className={getButtonClasses('primary', 'md')}
            >
              {resending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{resending ? 'Requesting...' : 'Resend Verification Email'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={checking}
            onClick={() => void handleRecheckStatus()}
            className={getButtonClasses('outline', 'md')}
          >
            {checking ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{checking ? 'Rechecking...' : 'Recheck Status'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
