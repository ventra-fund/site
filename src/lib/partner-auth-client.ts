import { createAuthClient } from 'better-auth/client';
import { twoFactorClient } from 'better-auth/client/plugins';

// Browser side of partner sign-in (/partner/login, /partner/setup, /partner/portal). Same origin, so
// no baseURL. The twoFactor plugin's redirect hook is left unset: the pages read
// `twoFactorRedirect` from the sign-in response themselves.
export const partnerAuthClient = createAuthClient({ plugins: [twoFactorClient()] });

/**
 * The authenticator-app URI with its issuer spelled out. Better Auth builds
 * `otpauth://totp/Ventra%20Fund:<email>?…&issuer=Ventra+Fund`, and some apps show that `+`
 * literally; rewritten with %20 throughout, apps list the account as "Ventra Fund" with the email.
 */
export function authenticatorUri(totpURI: string, issuer: string, email: string): string {
  const params = new URL(totpURI).searchParams;
  const query = [...params].map(([k, v]) => `${k}=${encodeURIComponent(k === 'issuer' ? issuer : v)}`).join('&');
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?${query}`;
}

/** The setup key from an authenticator URI, in groups of four for typing by hand. */
export function authenticatorKey(totpURI: string): string {
  const secret = new URL(totpURI).searchParams.get('secret') ?? '';
  return secret.match(/.{1,4}/g)?.join(' ') ?? secret;
}
