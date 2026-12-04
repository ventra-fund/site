import { z } from 'astro/zod';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, normalizeUsPhone } from './partner-account';

// The bodies POSTed by /partner/setup to /api/partner/account/*. Server-only, like the other schemas.

/** POST /api/partner/account/password: the first password on an account created by its sign-in link. */
export const passwordRequest = z.object({
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
    .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters.`),
});

/** POST /api/partner/account/phone: the best number to call, stored in E.164. */
export const phoneRequest = z.object({
  phone: z
    .string()
    .max(40, 'That number is too long.')
    .refine((s) => normalizeUsPhone(s) !== null, 'Please enter a 10-digit US phone number.')
    .transform((s) => normalizeUsPhone(s) as string),
});
