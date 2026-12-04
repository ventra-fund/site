// Rules for a partner's account (/partner/setup), shared by the page, its API routes and the auth
// config. No zod here, so the page scripts can import it; the request schemas are in
// partner-account-schema.ts.

// Twelve is long enough to resist guessing behind the sign-in rate limits, without asking for
// symbols. The authenticator app is optional, so the password may be the only factor.
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/** What authenticator apps show above the account's email (the TOTP URI's issuer). */
export const AUTHENTICATOR_ISSUER = 'Ventra Fund';

/**
 * A North American number as typed ("(555) 555-0123", "555.555.0123", "+1 555 555 0123") in
 * E.164 (+15555550123), or null when it isn't one: ten digits, after an optional leading 1, whose
 * area code and exchange don't start with 0 or 1.
 */
export function normalizeUsPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return null;
  return `+1${digits}`;
}

/** +15555550123 as (555) 555-0123; anything else unchanged. */
export function formatUsPhone(e164: string): string {
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164;
}
