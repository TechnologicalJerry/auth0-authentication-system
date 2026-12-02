import { AlertCircle, CheckCircle2, Shield } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import { MFAStatus } from '@/features/authentication/components/MFAStatus';
import { useMfa } from '../hooks/useMfa';
import { MFAChallenge } from './MFAChallenge';
import { MFAEnrollment } from './MFAEnrollment';
import { MFAMethodList } from './MFAMethodList';

export function MFASecurityView() {
  const { isAuthenticated, isLoading: authLoading } = useAuthentication();
  const {
    status,
    factors,
    methods,
    activeEnrollment,
    busy,
    error,
    successMessage,
    startEnrollment,
    confirmEnrollment,
    cancelEnrollment,
    deleteMethod,
  } = useMfa();

  if (!authLoading && !isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <Shield className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Sign in to Manage MFA
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Authenticate via Auth0 Universal Login to inspect and enroll MFA factors.
          </p>
        </div>
        <div className="flex justify-center">
          <LoginButton returnTo={APP_ROUTES.ACCOUNT_SECURITY_MFA} />
        </div>
      </div>
    );
  }

  const badgeStatus =
    status === 'unavailable'
      ? 'unsupported'
      : methods.length > 0
        ? 'enabled'
        : 'disabled';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            MFA Status:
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

      <MFAMethodList
        status={status}
        methods={methods}
        busy={busy}
        onDeleteMethod={deleteMethod}
      />

      <MFAEnrollment
        status={status}
        factors={factors}
        activeEnrollment={activeEnrollment}
        busy={busy}
        onStartEnrollment={startEnrollment}
        onConfirmEnrollment={confirmEnrollment}
        onCancelEnrollment={cancelEnrollment}
      />

      <MFAChallenge />
    </div>
  );
}
