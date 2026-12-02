import { useCallback, useEffect, useState } from 'react';
import { Info, Link2, Loader2, RefreshCw } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import type { ConnectedIdentityAccount } from '@/services/api/contracts';
import { getBadgeClasses, getButtonClasses, getCardClasses } from '@/lib/utils/ui-classes';
import { useCurrentUser } from '@/features/authentication/hooks/useCurrentUser';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import {
  derivePrimaryProviderFromSub,
  fetchConnectedAccountsList,
  parseApiFailure,
} from '../services/account.service';
import type { ContractSyncState } from '../types/account.types';

export function ConnectedAccounts() {
  const { isAuthenticated, isLoading: authLoading, sub, email } = useCurrentUser();
  const [accounts, setAccounts] = useState<ConnectedIdentityAccount[]>([]);
  const [syncState, setSyncState] = useState<ContractSyncState>('idle');
  const [error, setError] = useState<string | null>(null);

  const loadConnections = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setSyncState('idle');
      return;
    }

    setSyncState('loading');
    setError(null);
    try {
      const items = await fetchConnectedAccountsList();
      setAccounts(items);
      setSyncState('available');
    } catch (err) {
      const parsed = parseApiFailure(err);
      setSyncState(parsed.isMissingEndpoint ? 'endpoint_unavailable' : 'error');
      setError(parsed.message);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    void loadConnections();
  }, [loadConnections]);

  if (!authLoading && !isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <Link2 className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Sign in to View Connected Accounts
        </h2>
        <div className="flex justify-center">
          <LoginButton returnTo={APP_ROUTES.ACCOUNT_CONNECTIONS} />
        </div>
      </div>
    );
  }

  const primaryProvider = derivePrimaryProviderFromSub(sub);

  return (
    <div className="space-y-6">
      <div className={getCardClasses(true, 'space-y-4')}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Primary Authenticated Identity
          </h2>
          <span className={getBadgeClasses('success')}>Active Session</span>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              {primaryProvider?.connectionLabel ?? 'Auth0 Provider'}
            </p>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {sub ?? 'Unavailable'} {email ? `· ${email}` : ''}
            </p>
          </div>
          <span className={getBadgeClasses(primaryProvider?.isSocial ? 'primary' : 'default')}>
            {primaryProvider?.isSocial ? 'Social Identity' : 'Primary Auth0'}
          </span>
        </div>
      </div>

      <div className={getCardClasses(true, 'space-y-4')}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Secondary Linked Identity Providers
          </h3>
          <button
            type="button"
            disabled={syncState === 'loading'}
            onClick={() => void loadConnections()}
            className={getButtonClasses('ghost', 'sm')}
          >
            {syncState === 'loading' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Refresh</span>
          </button>
        </div>

        {syncState === 'endpoint_unavailable' || syncState === 'error' ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Backend Connected Accounts API Not Available ({syncState === 'endpoint_unavailable' ? '404 / Contract Ready' : 'Unavailable'})
                </p>
                <p className="leading-relaxed opacity-90">
                  The standard Auth0 React SDK does not expose secondary linked accounts on ID
                  tokens by default. Full multi-provider account linking/listing requires either a
                  backend endpoint (<code className="font-mono">GET /api/v1/account/connections</code>)
                  or Auth0 My Account Connected Accounts configuration.
                  {error ? ` (${error})` : ''}
                </p>
              </div>
            </div>
          </div>
        ) : accounts.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No additional linked identity providers were returned by the backend.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {accounts.map((acc) => (
              <li key={acc.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {acc.connection} ({acc.provider})
                  </p>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {acc.userId}
                  </p>
                </div>
                <span className={getBadgeClasses(acc.isSocial ? 'primary' : 'default')}>
                  {acc.isSocial ? 'Social' : 'Enterprise / DB'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
