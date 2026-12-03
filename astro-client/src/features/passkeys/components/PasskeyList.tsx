import { useState } from 'react';
import { Fingerprint, Trash2 } from 'lucide-react';
import { formatDateTime } from '@/lib/utils/format';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import type {
  EnrolledPasskeyCredential,
  PasskeyCapabilityStatus,
} from '../types/passkey.types';

interface PasskeyListProps {
  status: PasskeyCapabilityStatus;
  passkeys: EnrolledPasskeyCredential[];
  busy: boolean;
  onRemovePasskey: (id: string) => Promise<boolean>;
}

export function PasskeyList({
  status,
  passkeys,
  busy,
  onRemovePasskey,
}: PasskeyListProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (status === 'loading') {
    return (
      <div className={getCardClasses(true, 'text-sm text-slate-600 dark:text-slate-400')}>
        Loading registered passkeys...
      </div>
    );
  }

  if (status === 'unavailable') {
    return (
      <div className={getCardClasses(true, 'space-y-2')}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Registered Passkeys &amp; WebAuthn Credentials
          </h3>
          <span className={getBadgeClasses('danger')}>Unavailable</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Passkey inventory could not be retrieved because Auth0 My Account API is unavailable or
          lacks required scopes in your current tenant configuration.
        </p>
      </div>
    );
  }

  return (
    <div className={getCardClasses(true, 'space-y-4')}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Registered Passkeys &amp; WebAuthn Credentials
        </h3>
        <span className={getBadgeClasses(passkeys.length > 0 ? 'success' : 'default')}>
          {passkeys.length} Registered
        </span>
      </div>

      {passkeys.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No passkeys or WebAuthn authenticators are currently registered on this account.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {passkeys.map((cred) => {
            const label =
              cred.type === 'passkey'
                ? `Passkey (${cred.credential_device_type === 'multi_device' ? 'Synced' : 'Device-Bound'})`
                : cred.type === 'webauthn-platform'
                  ? cred.name || 'Platform Authenticator'
                  : cred.name || 'Roaming Security Key';

            return (
              <li
                key={cred.id}
                className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <Fingerprint className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {label}
                      </span>
                      {cred.type === 'passkey' && cred.credential_backed_up && (
                        <span className={getBadgeClasses('primary')}>Synced Backup</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Registered {formatDateTime(cred.created_at)}
                      {cred.last_auth_at ? ` · Last used ${formatDateTime(cred.last_auth_at)}` : ''}
                    </p>
                  </div>
                </div>

                {confirmingId === cred.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        await onRemovePasskey(cred.id);
                        setConfirmingId(null);
                      }}
                      className={getButtonClasses('danger', 'sm')}
                    >
                      Confirm Revoke
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmingId(null)}
                      className={getButtonClasses('ghost', 'sm')}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmingId(cred.id)}
                    className={getButtonClasses('outline', 'sm')}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                    <span>Revoke</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
