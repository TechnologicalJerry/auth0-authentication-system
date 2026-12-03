import { ArrowRight, Fingerprint, Link2, MailCheck, ShieldCheck } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import { MFAStatus, type SecurityFeatureStatus } from '@/features/authentication/components/MFAStatus';
import { useMfa } from '@/features/mfa/hooks/useMfa';
import { usePasskeys } from '@/features/passkeys/hooks/usePasskeys';
import { derivePrimaryProviderFromSub } from '../services/account.service';

export function SecurityDashboard() {
  const { isAuthenticated, isLoading } = useAuthentication();
  const { emailVerified, sub } = useCurrentUser();
  const mfa = useMfa();
  const passkeyState = usePasskeys();

  if (!isLoading && !isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <ShieldCheck className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Sign in to View Security Settings
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Authenticate via Auth0 Universal Login to inspect MFA, passkeys, and verification state.
          </p>
        </div>
        <div className="flex justify-center">
          <LoginButton returnTo={APP_ROUTES.ACCOUNT_SECURITY} />
        </div>
      </div>
    );
  }

  const mfaBadgeStatus: SecurityFeatureStatus =
    mfa.status === 'loading'
      ? 'pending'
      : mfa.status === 'unavailable'
        ? 'unsupported'
        : mfa.methods.length > 0
          ? 'enabled'
          : 'disabled';

  const passkeyBadgeStatus: SecurityFeatureStatus = !passkeyState.capabilities.supported
    ? 'unsupported'
    : passkeyState.status === 'loading'
      ? 'pending'
      : passkeyState.status === 'unavailable'
        ? 'unsupported'
        : passkeyState.passkeys.length > 0
          ? 'enabled'
          : 'disabled';

  const emailBadgeStatus: SecurityFeatureStatus = emailVerified ? 'enabled' : 'requires_action';
  const primaryProvider = derivePrimaryProviderFromSub(sub);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className={getCardClasses(true, 'flex flex-col justify-between gap-4')}>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <MFAStatus status={mfaBadgeStatus} />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Multi-Factor Authentication
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {mfa.status === 'available'
                ? `${mfa.methods.length} confirmed factor(s) on your account.`
                : 'Managed via Auth0 My Account API or Universal Login MFA policies.'}
            </p>
          </div>
          <a href={APP_ROUTES.ACCOUNT_SECURITY_MFA} className={getButtonClasses('outline', 'sm')}>
            <span>Manage MFA</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className={getCardClasses(true, 'flex flex-col justify-between gap-4')}>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Fingerprint className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <MFAStatus status={passkeyBadgeStatus} />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Passkeys &amp; WebAuthn
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {!passkeyState.capabilities.supported
                ? 'Browser does not support WebAuthn PublicKeyCredential.'
                : passkeyState.status === 'available'
                  ? `${passkeyState.passkeys.length} registered credential(s).`
                  : 'WebAuthn supported; requires tenant My Account & Passkeys enabled.'}
            </p>
          </div>
          <a
            href={APP_ROUTES.ACCOUNT_SECURITY_PASSKEYS}
            className={getButtonClasses('outline', 'sm')}
          >
            <span>Manage Passkeys</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className={getCardClasses(true, 'flex flex-col justify-between gap-4')}>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <MailCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <MFAStatus
                status={emailBadgeStatus}
                label={emailVerified ? 'Verified' : 'Requires action'}
              />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Email Verification
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {emailVerified
                ? 'Your primary email address has been verified with Auth0.'
                : 'Email verification is recommended to protect account recovery.'}
            </p>
          </div>
          <a href={APP_ROUTES.ACCOUNT_VERIFY_EMAIL} className={getButtonClasses('outline', 'sm')}>
            <span>Verification Status</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className={getCardClasses(true, 'space-y-3')}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Primary Sign-In Identity
            </h3>
            <span className={getBadgeClasses('primary')}>
              {primaryProvider?.isSocial ? 'Social / External IdP' : 'Auth0 Identity'}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Active session authenticated via{' '}
            <strong>{primaryProvider?.connectionLabel ?? 'Auth0'}</strong>.
          </p>
          <a href={APP_ROUTES.ACCOUNT_CONNECTIONS} className={getButtonClasses('ghost', 'sm')}>
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Inspect Connected Providers</span>
          </a>
        </div>

        <div className={getCardClasses(true, 'space-y-3')}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Available Tenant Factors
          </h3>
          {mfa.status === 'available' && mfa.factors.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {mfa.factors.map((factor) => (
                <span key={factor.type} className={getBadgeClasses('default')}>
                  {factor.type}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {mfa.status === 'unavailable'
                ? 'Tenant factor discovery requires Auth0 My Account API scopes (`read:me:factors`).'
                : 'No additional factors reported by Auth0 for this user session.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
