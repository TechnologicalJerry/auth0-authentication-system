export interface DashboardMetricPlaceholder {
  id: string;
  label: string;
  value: string;
  hint: string;
  targetPhase: string;
}

export const DASHBOARD_PLACEHOLDER_METRICS: DashboardMetricPlaceholder[] = [
  {
    id: 'session-status',
    label: 'Authentication Status',
    value: 'Unauthenticated (Phase 1)',
    hint: 'Auth0 Universal Login + PKCE connects in Phase 2',
    targetPhase: 'Phase 2',
  },
  {
    id: 'assigned-roles',
    label: 'Assigned Roles',
    value: '0 Loaded',
    hint: 'Resolved from GET /api/v1/users/me & Auth0 claims',
    targetPhase: 'Phase 3',
  },
  {
    id: 'effective-permissions',
    label: 'Effective Permissions',
    value: '0 Loaded',
    hint: 'Enforced by backend RBAC & client guards',
    targetPhase: 'Phase 3',
  },
];
