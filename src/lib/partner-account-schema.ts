import { z } from 'astro/zod';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, normalizeUsPhone } from './partner-account';

// The bodies POSTed by /partner/setup and /partner/portal to /api/partner/account/*. Server-only,
// like the other schemas.

/** POST /api/partner/account/password: the first password on an account created by its sign-in link. */
export const passwordRequest = z.object({
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
    .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters.`),
});

/**
 * POST /api/partner/account/delete: the account's current password. Required, not optional:
 * Better Auth's deleteUser only checks a password it's given.
 */
export const deleteAccountRequest = z.object({
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(PASSWORD_MAX_LENGTH, "That password isn't right."),
});

/** POST /api/partner/account/phone: the best number to call, stored in E.164. */
export const phoneRequest = z.object({
  phone: z
    .string()
    .max(40, 'That number is too long.')
    .refine((s) => normalizeUsPhone(s) !== null, 'Please enter a 10-digit US phone number.')
    .transform((s) => normalizeUsPhone(s) as string),
});
