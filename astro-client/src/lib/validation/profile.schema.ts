import { z } from 'zod';

/**
 * Client-side validation schema aligned with backend PATCH /api/v1/users/me contract.
 * Excludes protected fields (roles, permissions, isActive, isBlocked).
 */
export const updateUserProfileSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').max(100).optional(),
    lastName: z.string().trim().min(1, 'Last name is required').max(100).optional(),
    displayName: z
      .string()
      .trim()
      .min(2, 'Display name must be at least 2 characters')
      .max(120)
      .optional(),
    profilePicture: z
      .union([z.string().trim().url('Profile picture must be a valid URL'), z.literal('')])
      .transform((val) => (val === '' ? null : val))
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one profile field must be updated',
  });

export type UpdateUserProfileFormValues = z.infer<typeof updateUserProfileSchema>;

/**
 * Runtime validation schema for backend ApplicationUser responses.
 */
export const applicationUserSchema = z.object({
  id: z.string(),
  auth0UserId: z.string(),
  email: z.string().email(),
  emailVerified: z.boolean(),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  displayName: z.string().nullable(),
  profilePicture: z.string().nullable(),
  isActive: z.boolean(),
  isBlocked: z.boolean(),
  lastLoginAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  roles: z.array(z.string()).optional(),
  permissions: z.array(z.string()).optional(),
});

/**
 * Validation schema for account-level notification and language preferences.
 */
export const accountPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']),
  language: z.enum(['en', 'es', 'fr', 'de']),
  securityAlertsEmail: z.boolean(),
  loginNotifications: z.boolean(),
  compactLayout: z.boolean(),
});

export type AccountPreferencesFormValues = z.infer<typeof accountPreferencesSchema>;
