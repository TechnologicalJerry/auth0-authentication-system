import type { AccountPreferencesDto, ConnectedIdentityAccount } from '@/services/api/contracts';
import type { ApplicationUser } from '@/types/user.types';

export type ContractSyncState =
  | 'idle'
  | 'loading'
  | 'available'
  | 'endpoint_unavailable'
  | 'error';

export interface AccountProfileState {
  backendUser: ApplicationUser | null;
  syncState: ContractSyncState;
  error: string | null;
}

export interface ConnectedAccountsState {
  accounts: ConnectedIdentityAccount[];
  syncState: ContractSyncState;
  error: string | null;
}

export interface PreferencesSyncState {
  preferences: AccountPreferencesDto;
  syncState: ContractSyncState;
  error: string | null;
}
