import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getBadgeClasses, getButtonClasses } from '@/lib/utils/ui-classes';
import {
  SOCIAL_PROVIDERS,
  type SocialProviderConfig,
  type SocialProviderId,
} from '../constants/social.constants';
import { useAuthentication } from '../hooks/useAuthentication';

interface SocialLoginButtonsProps {
  returnTo?: string;
  mode?: 'login' | 'signup';
}

function SocialProviderIcon({ id }: { id: SocialProviderId }) {
  switch (id) {
    case 'google':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
          />
        </svg>
      );
    case 'github':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 2C6.48 2 2 6.58 2 12.26c0 4.5 2.86 8.32 6.84 9.67.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.89-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.37-2.22-.26-4.55-1.14-4.55-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05A9.35 9.35 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"
          />
        </svg>
      );
    case 'microsoft':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M2 3h9v9H2V3Zm11 0h9v9h-9V3ZM2 14h9v9H2v-9Zm11 0h9v9h-9v-9Z" />
        </svg>
      );
    case 'apple':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M16.36 12.82c.02 2.28 2 3.04 2.02 3.05-.02.05-.31 1.09-1.04 2.15-.63.92-1.29 1.84-2.32 1.86-1.01.02-1.34-.6-2.5-.6-1.15 0-1.52.58-2.48.62-1 .04-1.76-1-2.4-1.92-1.3-1.88-2.3-5.31-.96-7.63.66-1.15 1.85-1.88 3.14-1.9.98-.02 1.9.66 2.5.66.6 0 1.72-.82 2.9-.7.49.02 1.88.2 2.77 1.5-.07.05-1.65.96-1.63 2.91Zm-1.9-5.73c.52-.63.88-1.51.78-2.39-.76.03-1.68.5-2.22 1.14-.48.56-.9 1.46-.79 2.32.85.07 1.71-.43 2.23-1.07Z"
          />
        </svg>
      );
    case 'facebook':
      return (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z"
          />
        </svg>
      );
  }
}

export function SocialLoginButtons({ returnTo, mode = 'login' }: SocialLoginButtonsProps) {
  const { login, loginWithConnection, isLoading } = useAuthentication();
  const [activeProvider, setActiveProvider] = useState<SocialProviderId | null>(null);

  const handleSocialAuth = async (provider: SocialProviderConfig) => {
    setActiveProvider(provider.id);
    try {
      if (provider.enabled && provider.connection) {
        // Explicit direct connection routing via Auth0 SDK
        await loginWithConnection(provider.connection, { returnTo });
      } else {
        // Fall back safely to Auth0 Universal Login where tenant social connections live
        await login({ returnTo });
      }
    } finally {
      setActiveProvider(null);
    }
  };

  const hasExplicitConnections = SOCIAL_PROVIDERS.some((p) => p.enabled);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {mode === 'login' ? 'Social Identity Providers' : 'Sign up with a Social Provider'}
        </span>
        <span className={getBadgeClasses(hasExplicitConnections ? 'success' : 'default')}>
          {hasExplicitConnections ? 'Direct Connections' : 'Via Universal Login'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SOCIAL_PROVIDERS.map((provider) => {
          const busy = isLoading || activeProvider === provider.id;
          return (
            <button
              key={provider.id}
              type="button"
              disabled={busy}
              onClick={() => void handleSocialAuth(provider)}
              aria-label={`Continue with ${provider.label}`}
              className={getButtonClasses('outline', 'sm', 'justify-start px-3 py-2 h-9')}
            >
              {activeProvider === provider.id ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <SocialProviderIcon id={provider.id} />
              )}
              <span className="truncate">
                {provider.enabled ? `Continue with ${provider.label}` : `${provider.label} (Universal)`}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {hasExplicitConnections
          ? 'Configured providers initiate direct Auth0 connections; others route through Auth0 Universal Login.'
          : 'Social providers shown above route via Auth0 Universal Login unless direct PUBLIC_AUTH0_CONNECTION_* flags are configured.'}
      </p>
    </div>
  );
}
