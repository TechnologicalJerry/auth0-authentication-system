import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useAuthentication } from '../hooks/useAuthentication';
import {
  consumePendingReturnTo,
  getUrlOAuthError,
  hasOAuthCallbackParams,
} from '../services/auth0.service';
import type { AuthErrorInfo } from '../types/auth.types';

/**
 * Handles Auth0 OAuth redirect callbacks on `/auth/callback`.
 * Prevents duplicate callback processing and enforces open-redirect safe destinations.
 */
export function AuthCallbackView() {
  const { isAuthenticated, isLoading, error } = useAuthentication();
  const hasRedirectedRef = useRef(false);
  const [urlError, setUrlError] = useState<AuthErrorInfo | null>(null);
  const [hadCallbackParams, setHadCallbackParams] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setHadCallbackParams(hasOAuthCallbackParams(window.location.search));
    const parsedError = getUrlOAuthError(window.location.search);
    if (parsedError) {
      setUrlError(parsedError);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isLoading || hasRedirectedRef.current) return;

    if (isAuthenticated) {
      hasRedirectedRef.current = true;
      const destination = consumePendingReturnTo(APP_ROUTES.DASHBOARD);
      window.location.replace(destination);
    }
  }, [isAuthenticated, isLoading]);

  const activeError = error ?? urlError;

  if (activeError) {
    return (
      <div className={getCardClasses(true, 'space-y-5 text-center')}>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Authentication Callback Failed
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{activeError.message}</p>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-500">
            Code: {activeError.code}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <a href={APP_ROUTES.LOGIN} className={getButtonClasses('primary', 'md')}>
            Return to Sign In
          </a>
          <a href={APP_ROUTES.HOME} className={getButtonClasses('outline', 'md')}>
            Go Home
          </a>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Authentication Confirmed
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Redirecting to your workspace...
        </p>
      </div>
    );
  }

  if (!isLoading && !hadCallbackParams) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-6 text-center')}>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          No Pending Authentication Callback
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Start a secure sign-in session via Auth0 Universal Login to reach your dashboard.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <a href={APP_ROUTES.LOGIN} className={getButtonClasses('primary', 'md')}>
            Sign In
          </a>
          <a href={APP_ROUTES.HOME} className={getButtonClasses('outline', 'md')}>
            Return Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className={getCardClasses(true, 'space-y-4 py-10 text-center')}>
      <Loader2
        className="mx-auto h-10 w-10 animate-spin text-blue-600 dark:text-blue-400"
        aria-hidden="true"
      />
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Completing Authentication...
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Verifying your Auth0 PKCE authorization callback and initializing in-memory session state.
        </p>
      </div>
    </div>
  );
}
