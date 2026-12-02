import { useEffect, useState } from 'react';
import { Fingerprint, Loader2, AlertCircle } from 'lucide-react';
import { PasskeyError } from '@auth0/auth0-react';
import { appConfig } from '@/lib/config/app.config';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getButtonClasses } from '@/lib/utils/ui-classes';
import { useAuthentication } from '../hooks/useAuthentication';
import { sanitizeReturnTo } from '../services/auth0.service';

interface PasskeyLoginButtonProps {
  returnTo?: string;
}

export function PasskeyLoginButton({ returnTo }: PasskeyLoginButtonProps) {
  const { passkeyClient, isConfigured, isLoading, login } = useAuthentication();
  const [webAuthnSupported, setWebAuthnSupported] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const supported =
      typeof window !== 'undefined' &&
      typeof window.PublicKeyCredential !== 'undefined' &&
      typeof navigator.credentials !== 'undefined';
    setWebAuthnSupported(supported);
  }, []);

  const handlePasskeyLogin = async () => {
    setLocalError(null);

    if (!webAuthnSupported) {
      setLocalError('Passkeys (WebAuthn) are not supported by this browser. Use Universal Login below.');
      return;
    }

    if (!isConfigured || !passkeyClient) {
      setLocalError('Auth0 client configuration is incomplete. Check your .env settings.');
      return;
    }

    setSubmitting(true);
    try {
      await passkeyClient.login({
        audience: appConfig.auth0.audience,
        scope: appConfig.auth0.scope,
      });

      const safeTarget = sanitizeReturnTo(returnTo, APP_ROUTES.DASHBOARD);
      window.location.replace(safeTarget);
    } catch (err) {
      if (err instanceof PasskeyError) {
        setLocalError(
          'Passkey sign-in could not be completed or was cancelled. You can retry or fall back to Auth0 Universal Login.',
        );
      } else {
        setLocalError(
          'Direct passkey authentication failed. Ensure Passkeys & WebAuthn are enabled in your Auth0 tenant or use Universal Login.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => void handlePasskeyLogin()}
        disabled={isLoading || submitting || !webAuthnSupported}
        className={getButtonClasses('secondary', 'md', 'w-full')}
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Fingerprint className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        )}
        <span>
          {!webAuthnSupported
            ? 'Passkeys Unsupported in This Browser'
            : submitting
              ? 'Verifying Passkey...'
              : 'Sign in with a Passkey'}
        </span>
      </button>

      {localError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <div className="space-y-1.5">
              <p>{localError}</p>
              <button
                type="button"
                onClick={() => void login({ returnTo })}
                className="font-semibold underline hover:no-underline"
              >
                Use Standard Auth0 Universal Login instead
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
