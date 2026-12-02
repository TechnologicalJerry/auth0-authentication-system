import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { AuthenticationMethod } from '@auth0/auth0-react';
import { formatDateTime } from '@/lib/utils/format';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { MFA_FACTOR_LABELS, type MfaCapabilityStatus } from '../types/mfa.types';

interface MFAMethodListProps {
  status: MfaCapabilityStatus;
  methods: AuthenticationMethod[];
  busy: boolean;
  onDeleteMethod: (id: string) => Promise<boolean>;
}

export function MFAMethodList({
  status,
  methods,
  busy,
  onDeleteMethod,
}: MFAMethodListProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (status === 'loading') {
    return (
      <div className={getCardClasses(true, 'text-sm text-slate-600 dark:text-slate-400')}>
        Checking enrolled MFA authentication factors...
      </div>
    );
  }

  if (status === 'unavailable') {
    return (
      <div className={getCardClasses(true, 'space-y-2')}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Enrolled MFA Factors
          </h3>
          <span className={getBadgeClasses('danger')}>Unsupported / Not Enabled</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Auth0 My Account API is not enabled or authorized for this client. Enable the My Account
          API in your Auth0 Dashboard to list and manage enrolled factors directly in-app, or manage
          factors during Auth0 Universal Login MFA prompts.
        </p>
      </div>
    );
  }

  return (
    <div className={getCardClasses(true, 'space-y-4')}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Enrolled MFA Factors
        </h3>
        <span className={getBadgeClasses(methods.length > 0 ? 'success' : 'default')}>
          {methods.length} Enrolled
        </span>
      </div>

      {methods.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No secondary MFA authentication factors are currently enrolled on your account.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {methods.map((method) => {
            const title = MFA_FACTOR_LABELS[method.type] ?? method.type;
            const confirmed = 'confirmed' in method ? Boolean(method.confirmed) : true;
            const detail =
              method.type === 'phone'
                ? method.phone_number
                : method.type === 'email'
                  ? method.email
                  : 'name' in method && method.name
                    ? method.name
                    : null;

            return (
              <li
                key={method.id}
                className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {title}
                    </span>
                    <span className={getBadgeClasses(confirmed ? 'success' : 'warning')}>
                      {confirmed ? 'Enabled' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {detail ? `${detail} · ` : ''}Added {formatDateTime(method.created_at)}
                  </p>
                </div>

                {confirmingId === method.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        await onDeleteMethod(method.id);
                        setConfirmingId(null);
                      }}
                      className={getButtonClasses('danger', 'sm')}
                    >
                      Confirm Remove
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
                    onClick={() => setConfirmingId(method.id)}
                    className={getButtonClasses('outline', 'sm')}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                    <span>Remove</span>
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
