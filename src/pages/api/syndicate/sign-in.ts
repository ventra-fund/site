import type { APIRoute } from 'astro';
import { TURNSTILE_SECRET_KEY } from 'astro:env/server';
import { z } from 'astro/zod';
import { methodNotAllowed, readJson, requireSecrets } from '@/lib/server/http';
import { verifyTurnstile } from '@/lib/server/turnstile';
import { isSameOrigin, reply, startStall } from '@/lib/server/syndicate-stub';

// Stub for /syndicate: there are no syndicate accounts yet, so every sign-in that passes Turnstile
// is declined, 0.2–1 s after the request arrived (src/lib/server/syndicate-stub.ts).
export const prerender = false;

const TAG = 'syndicate-sign-in';
// Must match the `action` syndicate.astro renders its widget with.
const TURNSTILE_ACTION = 'syndicate-sign-in';

// Only the token is kept: zod drops the email and password unread.
const signInRequest = z.object({ token: z.string().min(1).max(2048) });

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request)) return reply(403, { error: 'forbidden' });
  const stall = startStall();

  const read = await readJson(request);
  if ('response' in read) return read.response;
  const parsed = signInRequest.safeParse(read.payload);
  if (!parsed.success) return reply(400, { error: 'invalid_body' });

  const env = requireSecrets(TAG, { TURNSTILE_SECRET_KEY });
  if ('response' in env) return env.response;

  const url = new URL(request.url);
  const verified = await verifyTurnstile({
    tag: TAG,
    secret: env.secrets.TURNSTILE_SECRET_KEY,
    token: parsed.data.token,
    action: TURNSTILE_ACTION,
    ip: request.headers.get('CF-Connecting-IP'),
    hostname: url.hostname,
  });
  if (!verified) return reply(403, { error: 'verification_failed' });

  await stall();
  return reply(401, { error: 'invalid_credentials' });
};

export const ALL: APIRoute = methodNotAllowed;
