import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Info, Loader2, Save, SlidersHorizontal } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { getBadgeClasses, getButtonClasses, getCardClasses, getInputClasses } from '@/lib/utils/ui-classes';
import { accountPreferencesSchema } from '@/lib/validation/profile.schema';
import { useAuthentication } from '@/features/authentication/hooks/useAuthentication';
import { LoginButton } from '@/features/authentication/components/LoginButton';
import {
  DEFAULT_ACCOUNT_PREFERENCES,
  applyThemePreference,
  fetchAccountPreferencesFromBackend,
  parseApiFailure,
  readStoredThemePreference,
  saveAccountPreferencesToBackend,
} from '../services/account.service';

export function AccountPreferences() {
  const { isAuthenticated, isLoading: authLoading } = useAuthentication();

  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [language, setLanguage] = useState<'en' | 'es' | 'fr' | 'de'>('en');
  const [securityAlertsEmail, setSecurityAlertsEmail] = useState(true);
  const [loginNotifications, setLoginNotifications] = useState(true);
  const [compactLayout, setCompactLayout] = useState(false);

  const [saving, setSaving] = useState(false);
  const [backendAvailable, setBackendAvailable] = useState<boolean | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setTheme(readStoredThemePreference());
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    void fetchAccountPreferencesFromBackend()
      .then((prefs) => {
        setTheme(prefs.theme);
        setLanguage(prefs.language);
        setSecurityAlertsEmail(prefs.securityAlertsEmail);
        setLoginNotifications(prefs.loginNotifications);
        setCompactLayout(prefs.compactLayout);
        setBackendAvailable(true);
      })
      .catch((err) => {
        const parsed = parseApiFailure(err);
        setBackendAvailable(!parsed.isMissingEndpoint ? null : false);
      });
  }, [authLoading, isAuthenticated]);

  if (!authLoading && !isAuthenticated) {
    return (
      <div className={getCardClasses(true, 'space-y-4 py-8 text-center')}>
        <SlidersHorizontal className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Sign in to Manage Account Preferences
        </h2>
        <div className="flex justify-center">
          <LoginButton returnTo={APP_ROUTES.ACCOUNT_PREFERENCES} />
        </div>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatusMessage(null);

    const parsed = accountPreferencesSchema.safeParse({
      theme,
      language,
      securityAlertsEmail,
      loginNotifications,
      compactLayout,
    });

    if (!parsed.success) {
      setStatusMessage(parsed.error.issues[0]?.message ?? 'Invalid preferences input.');
      return;
    }

    // Apply local theme UI preference cleanly (non-sensitive UI setting only)
    applyThemePreference(parsed.data.theme);

    setSaving(true);
    try {
      await saveAccountPreferencesToBackend(parsed.data);
      setBackendAvailable(true);
      setStatusMessage('Theme updated locally and account preferences saved to backend.');
    } catch (err) {
      const info = parseApiFailure(err);
      if (info.isMissingEndpoint) {
        setBackendAvailable(false);
        setStatusMessage(
          'Theme preference applied locally. Server persistence awaits backend PATCH /api/v1/account/preferences endpoint.',
        );
      } else {
        setStatusMessage(`Theme applied locally; backend sync reported: ${info.message}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setTheme(DEFAULT_ACCOUNT_PREFERENCES.theme);
    setLanguage(DEFAULT_ACCOUNT_PREFERENCES.language);
    setSecurityAlertsEmail(DEFAULT_ACCOUNT_PREFERENCES.securityAlertsEmail);
    setLoginNotifications(DEFAULT_ACCOUNT_PREFERENCES.loginNotifications);
    setCompactLayout(DEFAULT_ACCOUNT_PREFERENCES.compactLayout);
    applyThemePreference('system');
    setStatusMessage('Reset preferences to defaults.');
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className={getCardClasses(true, 'space-y-6')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Display, Language &amp; Notification Settings
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            UI theme is stored safely in browser preferences; account preferences sync via documented
            backend API contracts when available.
          </p>
        </div>
        <span className={getBadgeClasses(backendAvailable ? 'success' : 'default')}>
          {backendAvailable ? 'Backend Synced' : 'Local Theme + API Contract'}
        </span>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200"
        >
          <div className="flex items-start gap-2">
            {backendAvailable ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <p>{statusMessage}</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="pref-theme"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Theme Preference
          </label>
          <select
            id="pref-theme"
            value={theme}
            onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}
            className={getInputClasses(false)}
          >
            <option value="system">System Default</option>
            <option value="light">Light Mode</option>
            <option value="dark">Dark Mode</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="pref-language"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Preferred Language
          </label>
          <select
            id="pref-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'es' | 'fr' | 'de')}
            className={getInputClasses(false)}
          >
            <option value="en">English (US)</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
            <option value="de">Deutsch</option>
          </select>
        </div>
      </div>

      <fieldset className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <legend className="text-sm font-medium text-slate-900 dark:text-white">
          Notifications &amp; Workspace Layout
        </legend>

        <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={securityAlertsEmail}
            onChange={(e) => setSecurityAlertsEmail(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Email me about critical account security events</span>
        </label>

        <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={loginNotifications}
            onChange={(e) => setLoginNotifications(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Notify me on sign-in from new devices</span>
        </label>

        <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={compactLayout}
            onChange={(e) => setCompactLayout(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>Use compact workspace spacing</span>
        </label>
      </fieldset>

      <div className="flex flex-wrap justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={handleReset}
          disabled={saving}
          className={getButtonClasses('ghost', 'md')}
        >
          Reset Defaults
        </button>
        <button type="submit" disabled={saving} className={getButtonClasses('primary', 'md')}>
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
        </button>
      </div>
    </form>
  );
}
