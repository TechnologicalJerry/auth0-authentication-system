import { z } from 'zod';

/**
 * Client-side validation schema aligned with backend PATCH /api/v1/users/me contract.
 */
export const updateUserProfileSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').max(100).optional(),
    lastName: z.string().trim().min(1, 'Last name is required').max(100).optional(),
    displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(120).optional(),
    profilePicture: z.string().url('Profile picture must be a valid URL').nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field must be updated',
  });

export type UpdateUserProfileFormValues = z.infer<typeof updateUserProfileSchema>;
