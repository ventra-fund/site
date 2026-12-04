import type { APIRoute } from 'astro';
import { isAPIError } from 'better-auth/api';
import { CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL, RESEND_API_KEY } from 'astro:env/server';
import { formatUsPhone } from '@/lib/partner-account';
import { deleteAccountRequest } from '@/lib/partner-account-schema';
import { getAuth } from '@/lib/server/auth';
import { sendEmail } from '@/lib/server/email';
import { invalidBody, json, methodNotAllowed, readJson } from '@/lib/server/http';
import { accountDeletedNoticeEmail } from '@/lib/server/partner-email';
import { enforceRateLimit } from '@/lib/server/rate-limit';

// Deleting a partner's account (/partner/portal, Delete account), confirmed with their password.
// Better Auth's deleteUser is server-only, so it's reached through here; it removes the user, their
// sessions and password, and (by the schema's cascade) their authenticator app, and the response
// clears the session cookie. The team inbox is told, as it is about a saved number. Signed-in
// partners only (src/middleware.ts).
export const prerender = false;

const TAG = 'partner-delete';

export const POST: APIRoute = async ({ request, locals }) => {
  const { user } = locals.partnerSession!;
  // Every attempt checks the password, so attempts are capped.
  const limited = await enforceRateLimit(TAG, request, 'ACCOUNT_RATE_LIMIT');
  if (limited) return limited;

  const read = await readJson(request);
  if ('response' in read) return read.response;
  const parsed = deleteAccountRequest.safeParse(read.payload);
  if (!parsed.success) return invalidBody(parsed.error);

  const auth = await getAuth();
  if (!auth) return json(503, { error: 'auth_unavailable' });
  let cookies: string[];
  try {
    const { headers } = await auth.api.deleteUser({
      body: { password: parsed.data.password },
      headers: request.headers,
      returnHeaders: true,
    });
    cookies = headers.getSetCookie();
  } catch (err) {
    const code = isAPIError(err) ? String(err.body?.code ?? '') : '';
    if (code === 'INVALID_PASSWORD') return json(400, { error: 'invalid_password' });
    if (code === 'UNAUTHORIZED') return json(401, { error: 'unauthorized' });
    console.error(`[${TAG}] deleteUser failed`, err);
    return json(500, { error: 'failed' });
  }

  // The account is gone either way; a lost notice is only logged.
  if (RESEND_API_KEY && CONTACT_FROM_EMAIL && CONTACT_TO_EMAIL) {
    await sendEmail(TAG, RESEND_API_KEY, {
      from: CONTACT_FROM_EMAIL,
      to: CONTACT_TO_EMAIL,
      replyTo: user.email,
      ...accountDeletedNoticeEmail({ name: user.name, email: user.email, phone: user.phone ? formatUsPhone(user.phone) : null }),
    });
  } else {
    console.error(`[${TAG}] email secrets missing; the team wasn't told about a deleted account`);
  }

  const response = json(200, { ok: true });
  for (const cookie of cookies) response.headers.append('Set-Cookie', cookie);
  return response;
};

export const ALL: APIRoute = methodNotAllowed;
