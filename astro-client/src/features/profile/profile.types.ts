import type { ApplicationUser, UpdateUserProfilePayload } from '@/types/user.types';

export interface ProfileFeatureState {
  user: ApplicationUser | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  draft: UpdateUserProfilePayload;
}

export const INITIAL_PROFILE_STATE: ProfileFeatureState = {
  user: null,
  isLoading: false,
  isSaving: false,
  error: null,
  draft: {},
};
