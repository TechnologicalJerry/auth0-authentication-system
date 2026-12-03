import { AlertCircle, CheckCircle2, Fingerprint } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import { MFAStatus } from '@/features/authentication/components/MFAStatus';
import { usePasskeys } from '../hooks/usePasskeys';
import { PasskeyAuthentication } from './PasskeyAuthentication';
import { PasskeyList } from './PasskeyList';
import { PasskeyRegistration } from './PasskeyRegistration';

export function PasskeysSecurityView() {
  const { isAuthenticated, isLoading: authLoading } = useAuthentication();
  const {
    capabilities,
    status,
    passkeys,
    busy,
    error,
    successMessage,
    registerPasskey,
    removePasskey,
  } = usePasskeys();

  if (!authLoading && !isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <Fingerprint className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Sign in to Manage Passkeys
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Authenticate via Auth0 Universal Login or an existing passkey to manage device
            credentials.
          </p>
        </div>
        <div className="flex justify-center">
          <LoginButton returnTo={APP_ROUTES.ACCOUNT_SECURITY_PASSKEYS} />
        </div>
      </div>
    );
  }

  const badgeStatus = !capabilities.supported
    ? 'unsupported'
    : status === 'unavailable'
      ? 'unsupported'
      : passkeys.length > 0
        ? 'enabled'
        : 'disabled';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Passkey Status:
          </span>
          <MFAStatus status={badgeStatus} />
        </div>

        <a href={APP_ROUTES.ACCOUNT_SECURITY} className={getButtonClasses('outline', 'sm')}>
          Back to Security Dashboard
        </a>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{error}</p>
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

      <PasskeyRegistration
        capabilities={capabilities}
        status={status}
        busy={busy}
        onRegisterPasskey={registerPasskey}
      />

      <PasskeyList
        status={status}
        passkeys={passkeys}
        busy={busy}
        onRemovePasskey={removePasskey}
      />

      <PasskeyAuthentication returnTo={APP_ROUTES.ACCOUNT_SECURITY_PASSKEYS} />
    </div>
  );
}
