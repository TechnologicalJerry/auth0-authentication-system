import { PasskeyLoginButton } from '@/features/authentication/components/PasskeyLoginButton';
import { getCardClasses } from '@/lib/utils/ui-classes';

interface PasskeyAuthenticationProps {
  returnTo?: string;
}

export function PasskeyAuthentication({ returnTo }: PasskeyAuthenticationProps) {
  return (
    <div className={getCardClasses(true, 'space-y-3')}>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
        Re-authenticate / Test Passkey Sign-In
      </h3>
      <p className="text-xs text-slate-600 dark:text-slate-400">
        Triggers Auth0&apos;s WebAuthn assertion ceremony with automatic fallback to Auth0
        Universal Login if needed.
      </p>
      <PasskeyLoginButton returnTo={returnTo} />
    </div>
  );
}
