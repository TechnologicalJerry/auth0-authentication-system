import { getBadgeClasses } from '@/lib/utils/ui-classes';

export type SecurityFeatureStatus =
  | 'enabled'
  | 'disabled'
  | 'pending'
  | 'requires_action'
  | 'unsupported';

interface MFAStatusProps {
  status: SecurityFeatureStatus;
  label?: string;
}

const STATUS_STYLE_MAP: Record<
  SecurityFeatureStatus,
  { variant: 'success' | 'default' | 'warning' | 'danger'; defaultLabel: string }
> = {
  enabled: { variant: 'success', defaultLabel: 'Enabled' },
  disabled: { variant: 'default', defaultLabel: 'Disabled' },
  pending: { variant: 'warning', defaultLabel: 'Pending' },
  requires_action: { variant: 'warning', defaultLabel: 'Requires action' },
  unsupported: { variant: 'danger', defaultLabel: 'Unsupported' },
};

export function MFAStatus({ status, label }: MFAStatusProps) {
  const config = STATUS_STYLE_MAP[status];
  return <span className={getBadgeClasses(config.variant)}>{label ?? config.defaultLabel}</span>;
}
