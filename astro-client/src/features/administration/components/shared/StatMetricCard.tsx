import type { LucideIcon } from 'lucide-react';

interface StatMetricCardProps {
  label: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  unavailable?: boolean;
  tone?: 'default' | 'success' | 'warning' | 'danger';
}

const TONE_ICON_STYLES: Record<NonNullable<StatMetricCardProps['tone']>, string> = {
  default: 'text-blue-600 dark:text-blue-400',
  success: 'text-emerald-600 dark:text-emerald-400',
  warning: 'text-amber-600 dark:text-amber-400',
  danger: 'text-rose-600 dark:text-rose-400',
};

export function StatMetricCard({
  label,
  value,
  subtitle,
  icon: Icon,
  unavailable = false,
  tone = 'default',
}: StatMetricCardProps) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${
        unavailable
          ? 'border-dashed border-slate-300 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-950/50'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <Icon className={`h-4 w-4 shrink-0 ${TONE_ICON_STYLES[tone]}`} />
      </div>
      <p
        className={`mt-2 text-2xl font-bold ${
          unavailable
            ? 'text-sm font-semibold text-slate-500 dark:text-slate-400'
            : 'text-slate-900 dark:text-white'
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}
