import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { appConfig } from '@/lib/config/app.config';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import { SignupButton } from '@/features/authentication/components/SignupButton';
import { LogoutButton } from '@/features/authentication/components/LogoutButton';

export function DashboardAuthView() {
  const {
    isAuthenticated,
    isLoading,
    isConfigured,
    error,
    getAccessTokenSilently,
    clearError,
  } = useAuthentication();
  const { displayName, email, emailVerified, sub } = useCurrentUser();

  const [tokenCheckState, setTokenCheckState] = useState<'idle' | 'checking' | 'valid' | 'failed'>(
    'idle',
  );

  const handleSilentTokenCheck = async () => {
    setTokenCheckState('checking');
    const token = await getAccessTokenSilently();
    // Never log or expose the actual token value; verify acquisition status only
    setTokenCheckState(token ? 'valid' : 'failed');
  };

  if (isLoading) {
    return (
      <div className={getCardClasses(true, 'flex items-center justify-center py-12')}>
        <div role="status" className="inline-flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Resolving Auth0 session state...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Phase 2 Client Auth Boundary:</strong> Auth0 authentication state is managed
            client-side in memory. Astro static/SSR page shells are not server-enforced until
            Phase 4 architecture, and backend RBAC enforcement occurs on every API call.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">Authentication Issue ({error.code})</p>
                <p className="text-xs opacity-90">{error.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearError}
              className="text-xs font-medium underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {!isAuthenticated ? (
        <div className={getCardClasses(true, 'space-y-4 text-center py-8')}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <KeyRound className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="mx-auto max-w-md space-y-1.5">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Sign in to Access Your Dashboard
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isConfigured
                ? 'Authenticate via Auth0 Universal Login (PKCE) to establish an active session.'
                : 'Configure Auth0 variables in .env first, then sign in via Auth0 Universal Login.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <LoginButton returnTo={APP_ROUTES.DASHBOARD} variant="primary" size="md" label="Sign In" />
            <SignupButton returnTo={APP_ROUTES.DASHBOARD} variant="outline" size="md" label="Create Account" />
          </div>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <div className={getCardClasses(true, 'space-y-4')}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Authenticated Session
              </h2>
              <span className={getBadgeClasses('success')}>
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Active
              </span>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">User</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">{displayName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {email ?? 'Not provided'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Email Verified</dt>
                <dd>
                  <span className={getBadgeClasses(emailVerified ? 'success' : 'warning')}>
                    {emailVerified ? 'Verified' : 'Unverified'}
                  </span>
                </dd>
              </div>
              {sub && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Auth0 Subject</dt>
                  <dd className="truncate font-mono text-xs text-slate-700 dark:text-slate-300">
                    {sub}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <a href={APP_ROUTES.PROFILE} className={getButtonClasses('outline', 'sm')}>
                View Profile
              </a>
              <LogoutButton size="sm" variant="ghost" label="Sign Out" />
            </div>
          </div>

          <div className={getCardClasses(true, 'space-y-4')}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                In-Memory Token Lifecycle
              </h2>
              <span className={getBadgeClasses('primary')}>
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Memory Cache
              </span>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Access tokens are retained exclusively in memory by the Auth0 SDK for audience{' '}
              <code className="font-mono">{appConfig.auth0.audience}</code>. Refresh token rotation
              is supported automatically without <code className="font-mono">localStorage</code>.
            </p>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => void handleSilentTokenCheck()}
                disabled={tokenCheckState === 'checking'}
                className={getButtonClasses('secondary', 'sm')}
              >
                {tokenCheckState === 'checking' ? 'Acquiring...' : 'Verify Silent Token Retrieval'}
              </button>

              {tokenCheckState === 'valid' && (
                <span className={getBadgeClasses('success')}>Token Acquired in Memory</span>
              )}
              {tokenCheckState === 'failed' && (
                <span className={getBadgeClasses('danger')}>Silent Renewal Failed</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
