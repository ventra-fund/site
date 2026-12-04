import type { APIRoute } from 'astro';
import { isAPIError } from 'better-auth/api';
import { passwordRequest } from '@/lib/partner-account-schema';
import { getAuth } from '@/lib/server/auth';
import { invalidBody, json, methodNotAllowed, readJson } from '@/lib/server/http';

// The first password on a partner account (/partner/setup, step one). The account link signs a
// broker in without one; Better Auth's setPassword, which only adds a password where there is
// none, is server-only, so it's reached through here. Signed-in partners only (src/middleware.ts).
export const prerender = false;

const TAG = 'partner-password';

export const POST: APIRoute = async ({ request }) => {
  const read = await readJson(request);
  if ('response' in read) return read.response;
  const parsed = passwordRequest.safeParse(read.payload);
  if (!parsed.success) return invalidBody(parsed.error);

  const auth = await getAuth();
  if (!auth) return json(503, { error: 'auth_unavailable' });
  try {
    // Needs a session under a day old (Better Auth's "fresh" check), which one from the account link is.
    await auth.api.setPassword({ body: { newPassword: parsed.data.password }, headers: request.headers });
  } catch (err) {
    const code = isAPIError(err) ? String(err.body?.code ?? '') : '';
    if (code === 'PASSWORD_ALREADY_SET') return json(409, { error: 'password_already_set' });
    if (code === 'SESSION_NOT_FRESH') return json(401, { error: 'session_not_fresh' });
    console.error(`[${TAG}] setPassword failed`, err);
    return json(500, { error: 'failed' });
  }
  return json(200, { ok: true });
};

export const ALL: APIRoute = methodNotAllowed;
