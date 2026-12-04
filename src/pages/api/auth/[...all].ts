import type { APIRoute } from 'astro';
import { TURNSTILE_SECRET_KEY } from 'astro:env/server';
import { AUTH_PATHS, getAuth } from '@/lib/server/auth';
import { json } from '@/lib/server/http';
import { verifyTurnstile } from '@/lib/server/turnstile';

// Better Auth's handler, for admin and partner sign-in (see src/lib/server/auth.ts). On-demand like
// the form APIs.
export const prerender = false;

const TAG = 'auth';
const BASE = '/api/auth';
// The steps a script would hammer need a Turnstile token, each with the `action` of its page's
// widget. Sending an admin code costs an email and a stored code; entering one doesn't (each code
// allows 3 guesses, and a new one means passing Turnstile again). A partner's password is the
// thing a credential-stuffing script would try, so password sign-in is gated too; the authenticator
// step after it needs the short-lived cookie that sign-in sets, and allows 5 guesses.
const TURNSTILE_ACTIONS: Record<string, string> = {
  '/email-otp/send-verification-otp': 'admin-sign-in', // src/pages/admin/sign-in.astro
  '/sign-in/email': 'partner-sign-in', // src/pages/partner/login.astro
};
// A header rather than a body field, so Better Auth's own body validation is untouched.
const TOKEN_HEADER = 'x-captcha-response';

export const ALL: APIRoute = async ({ request }) => {
  const path = new URL(request.url).pathname.slice(BASE.length);
  // Better Auth mounts many endpoints; only the ones the sign-in flows use are let through.
  if (!AUTH_PATHS.has(path)) return json(404, { error: 'not_found' });

  // Checked before auth is touched, so a rejected request never starts anything on D1.
  const action = TURNSTILE_ACTIONS[path];
  if (action && request.method === 'POST') {
    if (!TURNSTILE_SECRET_KEY) {
      console.error(`[${TAG}] TURNSTILE_SECRET_KEY missing; refusing ${path}`);
      return json(503, { error: 'auth_unavailable' });
    }
    const token = request.headers.get(TOKEN_HEADER);
    const verified =
      !!token &&
      (await verifyTurnstile({
        tag: TAG,
        secret: TURNSTILE_SECRET_KEY,
        token,
        action,
        ip: request.headers.get('CF-Connecting-IP'),
      }));
    if (!verified) return json(403, { error: 'verification_failed' });
  }

  const auth = await getAuth();
  if (!auth) return json(503, { error: 'auth_unavailable' });
  return auth.handler(request);
};
