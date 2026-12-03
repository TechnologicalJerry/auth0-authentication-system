import { CheckCircle2, Loader2, ShieldAlert, User as UserIcon } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import { LogoutButton } from '@/features/authentication/components/LogoutButton';

export function ProfileAuthView() {
  const {
    user,
    isAuthenticated,
    isLoading,
    displayName,
    initials,
    email,
    emailVerified,
    picture,
    sub,
  } = useCurrentUser();

  if (isLoading) {
    return (
      <div className={getCardClasses(true, 'flex items-center justify-center py-12')}>
        <div role="status" className="inline-flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Loading Auth0 user profile...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <UserIcon className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="mx-auto max-w-md space-y-1.5">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Sign in to View Your Profile
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your OpenID Connect identity attributes are loaded directly from your active Auth0
            session once signed in.
          </p>
        </div>
        <div className="flex justify-center pt-2">
          <LoginButton returnTo={APP_ROUTES.PROFILE} variant="primary" size="md" label="Sign In with Auth0" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <p className="leading-relaxed">
            Identity attributes shown below are managed by Auth0 and presented read-only in Phase 2.
            Backend user profile editing (<code className="font-mono">PATCH /api/v1/users/me</code>)
            will be enabled in Phase 3.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={getCardClasses(true, 'space-y-5')}>
          <div className="flex items-center gap-4">
            {picture ? (
              <img
                src={picture}
                alt={displayName}
                className="h-16 w-16 rounded-full object-cover ring-2 ring-blue-500/20"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
                {initials}
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <h2 className="truncate text-base font-semibold text-slate-900 dark:text-white">
                {displayName}
              </h2>
              <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                {email ?? 'Email not provided'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className={getBadgeClasses(emailVerified ? 'success' : 'warning')}>
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              {emailVerified ? 'Verified Email' : 'Email Unverified'}
            </span>
          </div>

          <div className="pt-2">
            <LogoutButton variant="outline" size="sm" className="w-full" label="Sign Out" />
          </div>
        </div>

        <div className={getCardClasses(true, 'lg:col-span-2 space-y-4')}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Auth0 Identity Claims
          </h3>

          <dl className="divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-slate-500 dark:text-slate-400">Full Name</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                {user.name ?? 'Not provided'}
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-slate-500 dark:text-slate-400">Email Address</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                {email ?? 'Not provided'}
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-slate-500 dark:text-slate-400">Email Verification</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                {emailVerified ? 'Verified' : 'Not Verified'}
              </dd>
            </div>
            <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
              <dt className="text-slate-500 dark:text-slate-400">Auth0 User Identity (sub)</dt>
              <dd className="truncate font-mono text-xs text-slate-700 dark:text-slate-300">
                {sub ?? 'Unavailable'}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <a href={APP_ROUTES.ACCOUNT_PROFILE} className={getButtonClasses('primary', 'sm')}>
              Edit Profile &amp; Sync Backend
            </a>
            <a href={APP_ROUTES.ACCOUNT_SECURITY} className={getButtonClasses('outline', 'sm')}>
              Security Settings
            </a>
            <a href={APP_ROUTES.DASHBOARD} className={getButtonClasses('ghost', 'sm')}>
              Back to Dashboard
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
