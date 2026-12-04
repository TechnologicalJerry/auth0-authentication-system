export interface BreakdownDatum {
  key: string;
  label: string;
  value: number;
  secondaryLabel?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
}

interface BarBreakdownChartProps {
  title: string;
  description?: string;
  data: readonly BreakdownDatum[];
  loading?: boolean;
  emptyMessage?: string;
}

const BAR_COLORS: Record<NonNullable<BreakdownDatum['tone']>, string> = {
  primary: 'bg-blue-600 dark:bg-blue-500',
  success: 'bg-emerald-600 dark:bg-emerald-500',
  warning: 'bg-amber-500 dark:bg-amber-400',
  danger: 'bg-rose-600 dark:bg-rose-500',
  neutral: 'bg-slate-500 dark:bg-slate-400',
};

/**
 * Lightweight, responsive CSS/HTML data bar visualization requiring zero external chart libraries.
 */
export function BarBreakdownChart({
  title,
  description,
  data,
  loading = false,
  emptyMessage = 'No telemetry data returned for the selected range.',
}: BarBreakdownChartProps) {
  const maxValue = data.reduce((max, item) => (item.value > max ? item.value : max), 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
        {description && (
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{description}</p>
        )}
      </div>

      {loading ? (
        <div className="space-y-3 py-2" aria-busy="true">
          <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      ) : data.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {emptyMessage}
        </p>
      ) : (
        <ul className="space-y-3">
          {data.map((item) => {
            const percentage =
              maxValue > 0 ? Math.max(4, Math.round((item.value / maxValue) * 100)) : 0;
            const barClass = BAR_COLORS[item.tone ?? 'primary'];

            return (
              <li key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {item.label}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-400">
                    {item.value}
                    {item.secondaryLabel ? ` · ${item.secondaryLabel}` : ''}
                  </span>
                </div>
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  role="progressbar"
                  aria-valuenow={item.value}
                  aria-valuemin={0}
                  aria-valuemax={Math.max(maxValue, 1)}
                  aria-label={item.label}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                    style={{ width: item.value > 0 ? `${percentage}%` : '0%' }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
