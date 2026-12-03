import { Fingerprint, Loader2 } from 'lucide-react';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import type {
  BrowserWebAuthnCapabilities,
  PasskeyCapabilityStatus,
} from '../types/passkey.types';

interface PasskeyRegistrationProps {
  capabilities: BrowserWebAuthnCapabilities;
  status: PasskeyCapabilityStatus;
  busy: boolean;
  onRegisterPasskey: () => Promise<boolean>;
}

export function PasskeyRegistration({
  capabilities,
  status,
  busy,
  onRegisterPasskey,
}: PasskeyRegistrationProps) {
  const canAttemptRegistration =
    capabilities.supported && status !== 'unavailable' && status !== 'unauthenticated';

  return (
    <div className={getCardClasses(true, 'space-y-4')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Register a New Passkey
        </h3>
        <span
          className={getBadgeClasses(
            capabilities.supported
              ? capabilities.platformAuthenticatorAvailable
                ? 'success'
                : 'primary'
              : 'danger',
          )}
        >
          {!capabilities.supported
            ? 'WebAuthn Unsupported'
            : capabilities.platformAuthenticatorAvailable
              ? 'Platform Authenticator Ready'
              : 'WebAuthn Supported'}
        </span>
      </div>

      {!capabilities.supported ? (
        <p className="text-sm text-red-600 dark:text-red-400">
          Your current browser or security context does not support WebAuthn
          (<code className="font-mono">PublicKeyCredential</code>). Use a modern HTTPS browser
          supporting WebAuthn Level 2 to register passkeys.
        </p>
      ) : (
        <ol className="list-inside list-decimal space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
          <li>Click &ldquo;Register Passkey on This Device&rdquo; below.</li>
          <li>
            Approve the browser biometric, PIN, or hardware security key prompt when requested.
          </li>
          <li>
            Only the signed WebAuthn public credential is verified by Auth0; private keys never
            leave your device.
          </li>
        </ol>
      )}

      <button
        type="button"
        disabled={!canAttemptRegistration || busy}
        onClick={() => void onRegisterPasskey()}
        className={getButtonClasses('primary', 'md')}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Fingerprint className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{busy ? 'Completing WebAuthn Ceremony...' : 'Register Passkey on This Device'}</span>
      </button>
    </div>
  );
}
