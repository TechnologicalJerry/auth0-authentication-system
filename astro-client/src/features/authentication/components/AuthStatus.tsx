import { Loader2, User as UserIcon } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getButtonClasses } from '@/lib/utils/ui-classes';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { LogoutButton } from './LogoutButton';

interface AuthStatusProps {
  currentPath: string;
}

/**
 * Navigation authentication widget rendered inside the unified Header shell.
 */
export function AuthStatus({ currentPath }: AuthStatusProps) {
  const { isAuthenticated, isLoading, displayName, initials, picture } = useCurrentUser();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-2 px-2 text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <span className="hidden sm:inline">Checking session...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <a
          href={APP_ROUTES.LOGIN}
          className={getButtonClasses(
            currentPath === APP_ROUTES.LOGIN ? 'secondary' : 'ghost',
            'sm',
          )}
        >
          Sign in
        </a>
        <a
          href={APP_ROUTES.SIGNUP}
          className={getButtonClasses('primary', 'sm')}
        >
          Get started
        </a>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <a
        href={APP_ROUTES.PROFILE}
        title={`View profile for ${displayName}`}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        {picture ? (
          <img
            src={picture}
            alt={displayName}
            className="h-6 w-6 rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
            {initials || <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />}
          </span>
        )}
        <span className="hidden max-w-[140px] truncate sm:inline">{displayName}</span>
      </a>

      <LogoutButton size="sm" variant="outline" label="Sign out" />
    </div>
  );
}
