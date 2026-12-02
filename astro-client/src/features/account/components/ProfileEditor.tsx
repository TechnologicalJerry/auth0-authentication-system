import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, Save, User as UserIcon } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { formatDateTime } from '@/lib/utils/format';
import { getBadgeClasses, getButtonClasses, getCardClasses, getInputClasses } from '@/lib/utils/ui-classes';
import { updateUserProfileSchema } from '@/lib/validation/profile.schema';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import { useAccountProfile } from '../hooks/useAccountProfile';

export function ProfileEditor() {
  const {
    user: auth0User,
    isAuthenticated,
    isLoading: authLoading,
    displayName: auth0DisplayName,
    email,
    emailVerified,
    sub,
  } = useCurrentUser();
  const {
    backendUser,
    syncState,
    saving,
    error,
    successMessage,
    loadProfile,
    saveProfile,
    clearMessages,
  } = useAccountProfile();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setFirstName(backendUser?.firstName ?? auth0User?.givenName ?? '');
    setLastName(backendUser?.lastName ?? auth0User?.familyName ?? '');
    setDisplayName(backendUser?.displayName ?? auth0User?.name ?? auth0User?.nickname ?? '');
    setProfilePicture(backendUser?.profilePicture ?? auth0User?.picture ?? '');
  }, [backendUser, auth0User]);

  if (authLoading) {
    return (
      <div className={getCardClasses(true, 'flex items-center justify-center py-12')}>
        <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <UserIcon className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Sign in to Edit Your Profile
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Authenticate via Auth0 Universal Login to load and update your application profile.
          </p>
        </div>
        <div className="flex justify-center">
          <LoginButton returnTo={APP_ROUTES.ACCOUNT_PROFILE} />
        </div>
      </div>
    );
  }

  const handleReset = () => {
    clearMessages();
    setFieldErrors({});
    setFirstName(backendUser?.firstName ?? auth0User?.givenName ?? '');
    setLastName(backendUser?.lastName ?? auth0User?.familyName ?? '');
    setDisplayName(backendUser?.displayName ?? auth0User?.name ?? auth0User?.nickname ?? '');
    setProfilePicture(backendUser?.profilePicture ?? auth0User?.picture ?? '');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    clearMessages();

    const candidate = {
      ...(firstName.trim() && { firstName: firstName.trim() }),
      ...(lastName.trim() && { lastName: lastName.trim() }),
      ...(displayName.trim() && { displayName: displayName.trim() }),
      profilePicture: profilePicture.trim(),
    };

    const parsed = updateUserProfileSchema.safeParse(candidate);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    await saveProfile(parsed.data);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            Editable profile attributes sync through <code className="font-mono">PATCH /api/v1/users/me</code>.
            Core identity attributes (<code className="font-mono">email</code>,{' '}
            <code className="font-mono">auth0UserId</code>, and verification flags) remain read-only
            and are governed by Auth0 and backend authorization.
          </p>
        </div>
      </div>

      {syncState === 'error' && error && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>Backend profile sync failed: {error}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadProfile()}
              className="font-semibold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{successMessage}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={getCardClasses(true, 'space-y-4')}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Auth0 Identity Summary
          </h2>

          <dl className="space-y-3 text-xs">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Auth0 Display Name</dt>
              <dd className="font-medium text-slate-900 dark:text-white">{auth0DisplayName}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Primary Email (Read-only)</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {email ?? 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Email Verification</dt>
              <dd className="pt-1">
                <span className={getBadgeClasses(emailVerified ? 'success' : 'warning')}>
                  {emailVerified ? 'Verified' : 'Unverified'}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Auth0 Subject</dt>
              <dd className="truncate font-mono text-[11px] text-slate-700 dark:text-slate-300">
                {sub ?? 'Unavailable'}
              </dd>
            </div>
            {backendUser?.updatedAt && (
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Last Backend Sync</dt>
                <dd className="text-slate-700 dark:text-slate-300">
                  {formatDateTime(backendUser.updatedAt)}
                </dd>
              </div>
            )}
          </dl>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className={getCardClasses(true, 'lg:col-span-2 space-y-4')}
          noValidate
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Personal Information
            </h2>
            <span className={getBadgeClasses(syncState === 'available' ? 'success' : 'default')}>
              {syncState === 'loading'
                ? 'Syncing...'
                : syncState === 'available'
                  ? 'Backend Connected'
                  : 'Local Form Ready'}
            </span>
          </div>

          {fieldErrors['form'] && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {fieldErrors['form']}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-firstName"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                First Name
              </label>
              <input
                id="profile-firstName"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={saving}
                className={getInputClasses(Boolean(fieldErrors['firstName']))}
              />
              {fieldErrors['firstName'] && (
                <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors['firstName']}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-lastName"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Last Name
              </label>
              <input
                id="profile-lastName"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                disabled={saving}
                className={getInputClasses(Boolean(fieldErrors['lastName']))}
              />
              {fieldErrors['lastName'] && (
                <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors['lastName']}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-displayName"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Display Name
            </label>
            <input
              id="profile-displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={saving}
              className={getInputClasses(Boolean(fieldErrors['displayName']))}
            />
            {fieldErrors['displayName'] && (
              <p className="text-xs text-red-600 dark:text-red-400">{fieldErrors['displayName']}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-picture"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Profile Picture URL
            </label>
            <input
              id="profile-picture"
              type="url"
              value={profilePicture}
              onChange={(e) => setProfilePicture(e.target.value)}
              placeholder="https://example.com/avatar.png"
              disabled={saving}
              className={getInputClasses(Boolean(fieldErrors['profilePicture']))}
            />
            {fieldErrors['profilePicture'] && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {fieldErrors['profilePicture']}
              </p>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className={getButtonClasses('ghost', 'md')}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={getButtonClasses('primary', 'md')}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
