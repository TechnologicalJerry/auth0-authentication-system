import {
  ArrowRight,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Laptop,
  Link2,
  Loader2,
  MailCheck,
  Shield,
  SlidersHorizontal,
  User as UserIcon,
} from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { formatDateTime } from '@/lib/utils/format';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import { useAccountProfile } from '../hooks/useAccountProfile';

export function AccountOverview() {
  const {
    isAuthenticated,
    isLoading,
    displayName,
    initials,
    email,
    emailVerified,
    picture,
    sub,
  } = useCurrentUser();
  const { backendUser, syncState } = useAccountProfile();

  if (isLoading) {
    return (
      <div className={getCardClasses(true, 'flex items-center justify-center py-12')}>
        <div role="status" className="inline-flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Loading account overview...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <UserIcon className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Sign in to Manage Your Account
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Access your profile, security settings, MFA factors, passkeys, and preferences.
          </p>
        </div>
        <div className="flex justify-center">
          <LoginButton returnTo={APP_ROUTES.ACCOUNT} />
        </div>
      </div>
    );
  }

  const quickSections = [
    {
      title: 'Personal Information',
      description: 'Edit your display name and profile attributes via PATCH /api/v1/users/me.',
      href: APP_ROUTES.ACCOUNT_PROFILE,
      icon: UserIcon,
    },
    {
      title: 'Security Dashboard',
      description: 'Review MFA enrollment, passkeys, email verification, and sign-in methods.',
      href: APP_ROUTES.ACCOUNT_SECURITY,
      icon: Shield,
    },
    {
      title: 'MFA & Passkeys',
      description: 'Enroll TOTP/Guardian/SMS factors or register device WebAuthn passkeys.',
      href: APP_ROUTES.ACCOUNT_SECURITY_MFA,
      icon: Fingerprint,
    },
    {
      title: 'Connected Accounts',
      description: 'Inspect primary identity provider and linked social/enterprise connections.',
      href: APP_ROUTES.ACCOUNT_CONNECTIONS,
      icon: Link2,
    },
    {
      title: 'Active Sessions',
      description: 'Inspect application sessions and backend session contract status.',
      href: APP_ROUTES.ACCOUNT_SESSIONS,
      icon: Laptop,
    },
    {
      title: 'Email Verification',
      description: 'Confirm email verification state or request verification checks.',
      href: APP_ROUTES.ACCOUNT_VERIFY_EMAIL,
      icon: MailCheck,
    },
    {
      title: 'Roles & Permissions',
      description: 'Inspect your backend RBAC roles, granular permissions, and Auth0 claims.',
      href: APP_ROUTES.ACCOUNT_AUTHORIZATION,
      icon: KeyRound,
    },
    {
      title: 'Preferences',
      description: 'Configure theme, language, and security notification preferences.',
      href: APP_ROUTES.ACCOUNT_PREFERENCES,
      icon: SlidersHorizontal,
    },
  ];

  return (
    <div className="space-y-6">
      <div className={getCardClasses(true, 'flex flex-col justify-between gap-6 sm:flex-row sm:items-center')}>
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

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {backendUser?.displayName ?? displayName}
              </h2>
              <span className={getBadgeClasses(emailVerified ? 'success' : 'warning')}>
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                {emailVerified ? 'Email Verified' : 'Verification Pending'}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {email ?? 'Email not provided'}
            </p>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-500">
              Identity: {sub ?? 'Unavailable'}
            </p>
            {syncState === 'available' && backendUser?.createdAt && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Account created: {formatDateTime(backendUser.createdAt)}
              </p>
            )}
          </div>
        </div>

        <a href={APP_ROUTES.ACCOUNT_PROFILE} className={getButtonClasses('primary', 'sm')}>
          Edit Profile
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {quickSections.map((section) => {
          const Icon = section.icon;
          return (
            <a
              key={section.href}
              href={section.href}
              className={getCardClasses(
                true,
                'group flex flex-col justify-between gap-4 transition-colors hover:border-blue-400 dark:hover:border-blue-500',
              )}
            >
              <div className="space-y-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {section.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {section.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 group-hover:underline dark:text-blue-400">
                Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
