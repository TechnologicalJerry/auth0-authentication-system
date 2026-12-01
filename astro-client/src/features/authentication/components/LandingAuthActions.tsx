import { Loader2, ArrowRight } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses, getButtonClasses } from '@/lib/utils/ui-classes';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { LoginButton } from './LoginButton';
import { SignupButton } from './SignupButton';
import { LogoutButton } from './LogoutButton';

export function LandingAuthActions() {
  const { isAuthenticated, isLoading, displayName } = useCurrentUser();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-3">
        <span className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
          Checking Auth0 session...
        </span>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="flex flex-col items-center gap-4 pt-2">
        <span className={getBadgeClasses('success')}>
          Active Auth0 Session: {displayName}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a href={APP_ROUTES.DASHBOARD} className={getButtonClasses('primary', 'lg')}>
            <span>Open Dashboard</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a href={APP_ROUTES.PROFILE} className={getButtonClasses('outline', 'lg')}>
            View Profile
          </a>
          <LogoutButton variant="ghost" size="lg" label="Sign Out" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
      <LoginButton size="lg" variant="primary" label="Sign In" />
      <SignupButton size="lg" variant="outline" label="Create Account" />
      <a href={APP_ROUTES.DASHBOARD} className={getButtonClasses('ghost', 'lg')}>
        Dashboard Preview
      </a>
    </div>
  );
}
