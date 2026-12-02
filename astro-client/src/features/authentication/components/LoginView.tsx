import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { appConfig } from '@/lib/config/app.config';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useAuthentication } from '../hooks/useAuthentication';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { sanitizeReturnTo } from '../services/auth0.service';
import { LoginButton } from './LoginButton';
import { LogoutButton } from './LogoutButton';
import { PasskeyLoginButton } from './PasskeyLoginButton';
import { SocialLoginButtons } from './SocialLoginButtons';

export function LoginView() {
  const { isAuthenticated, isLoading, isConfigured, error, clearError } = useAuthentication();
  const { displayName, email } = useCurrentUser();
  const [returnTo, setReturnTo] = useState<string>(APP_ROUTES.DASHBOARD);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setReturnTo(sanitizeReturnTo(params.get('returnTo'), APP_ROUTES.DASHBOARD));
    }
  }, []);

  return (
    <div className={getCardClasses(true, 'space-y-6')}>
      {!isConfigured && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Auth0 Environment Not Configured</p>
              <p className="opacity-90">
                Populate <code className="font-mono">PUBLIC_AUTH0_DOMAIN</code> and{' '}
                <code className="font-mono">PUBLIC_AUTH0_CLIENT_ID</code> in{' '}
                <code className="font-mono">.env</code> to enable Auth0 Universal Login redirects.
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Authentication Error ({error.code})</p>
                <p className="opacity-90">{error.message}</p>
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

      {isAuthenticated ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-slate-900 dark:text-white">
                Signed in as {displayName}
              </p>
              {email && <p className="text-xs text-slate-600 dark:text-slate-400">{email}</p>}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <a
              href={APP_ROUTES.ACCOUNT}
              className={getButtonClasses('primary', 'md', 'flex-1')}
            >
              Account Settings
            </a>
            <LogoutButton variant="outline" size="md" className="flex-1" label="Sign Out" />
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <LoginButton
            returnTo={returnTo}
            variant="primary"
            size="lg"
            className="w-full"
            label={isLoading ? 'Checking session...' : 'Continue with Auth0 Universal Login'}
          />

          <PasskeyLoginButton returnTo={returnTo} />

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <SocialLoginButtons returnTo={returnTo} mode="login" />
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                Identity Security
              </span>
              <span className={getBadgeClasses('primary')}>OAuth 2.0 PKCE</span>
            </div>
            <dl className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center justify-between gap-3">
                <dt>Token Storage</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-200">
                  In-Memory Only (No localStorage)
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt>Post-Login Destination</dt>
                <dd className="font-mono text-[11px] text-slate-900 dark:text-slate-200">
                  {returnTo}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt>Audience</dt>
                <dd className="truncate font-mono text-[11px] text-slate-900 dark:text-slate-200">
                  {appConfig.auth0.audience}
                </dd>
              </div>
            </dl>
          </div>

          <p className="text-center text-xs text-slate-600 dark:text-slate-400">
            Need a new account?{' '}
            <a
              href={APP_ROUTES.SIGNUP}
              className="font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Sign up with Auth0
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
