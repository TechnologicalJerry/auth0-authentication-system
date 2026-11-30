import { useState } from 'react';
import { ArrowRight, Info, ShieldCheck } from 'lucide-react';
import { getButtonClasses } from '@/lib/utils/ui-classes';

interface AuthActionPlaceholderProps {
  mode: 'login' | 'signup';
  domain: string;
  redirectUri: string;
}

/**
 * Interactive island placeholder for Phase 2 Auth0 Universal Login (PKCE).
 * Deliberately performs no Auth0 network calls or token storage in Phase 1.
 */
export function AuthActionPlaceholder({
  mode,
  domain,
  redirectUri,
}: AuthActionPlaceholderProps) {
  const [noticeVisible, setNoticeVisible] = useState(false);

  const label =
    mode === 'login' ? 'Continue with Auth0 Universal Login' : 'Create Account via Auth0';

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setNoticeVisible(true)}
        className={getButtonClasses('primary', 'lg', 'w-full')}
      >
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        <span>{label}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>

      {noticeVisible && (
        <div
          role="status"
          className="rounded-lg border border-blue-200 bg-blue-50/80 p-3.5 text-left text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-200"
        >
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Phase 1 Architectural Placeholder</p>
              <p className="leading-relaxed opacity-90">
                Auth0 Universal Login (Authorization Code Flow + PKCE) will be connected in Phase 2
                targeting tenant <code className="font-mono">{domain}</code> and callback{' '}
                <code className="font-mono">{redirectUri}</code>.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
