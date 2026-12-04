import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { APP_ROUTES } from '@/lib/constants/routes';
import { BUTTON_VARIANTS } from '@/lib/utils/ui-classes';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

/**
 * Production React Error Boundary for interactive Astro Islands.
 * Prevents unexpected UI crashes from blanking the page and never leaks stack traces.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  public override state: AppErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intentionally avoid logging sensitive token/context details to browser console
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="mx-auto my-12 max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-rose-900/60 dark:bg-slate-900"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            Unexpected Interface Error
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            A rendering error interrupted this section. Reload this view or return home cleanly.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReset}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium ${BUTTON_VARIANTS.primary}`}
            >
              <RefreshCw className="h-4 w-4" />
              Retry View
            </button>
            <a
              href={APP_ROUTES.HOME}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium ${BUTTON_VARIANTS.outline}`}
            >
              <Home className="h-4 w-4" />
              Return Home
            </a>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
