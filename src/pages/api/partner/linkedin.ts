import type { APIRoute } from 'astro';
import { CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL, RESEND_API_KEY, TURNSTILE_SECRET_KEY } from 'astro:env/server';
import { linkedinRequest } from '@/lib/partner-schema';
import { invalidBody, json, methodNotAllowed, readJson, requireSecrets } from '@/lib/server/http';
import { sendEmail } from '@/lib/server/email';
import { linkedinNoticeEmail } from '@/lib/server/partner-email';
import { verifyTurnstile } from '@/lib/server/turnstile';
import { enforceRateLimit } from '@/lib/server/rate-limit';

// The optional follow-up on the onboarding page: a broker whose email was personal (so /api/partner
// had no firm to research) can add their LinkedIn profile, and it is forwarded to the team inbox.
// Nothing is researched or stored. Its own Turnstile check, since a token is single-use, and the
// same per-IP form limit as the first step.
export const prerender = false;

const TAG = 'partner-linkedin';
// Must match the `action` the follow-up widget is rendered with (see partner.astro).
const TURNSTILE_ACTION = 'partner-linkedin';

export const POST: APIRoute = async ({ request }) => {
  const limited = await enforceRateLimit(TAG, request);
  if (limited) return limited;

  const read = await readJson(request);
  if ('response' in read) return read.response;
  const parsed = linkedinRequest.safeParse(read.payload);
  if (!parsed.success) return invalidBody(parsed.error);
  const { firstName, email, linkedin, token } = parsed.data;

  const env = requireSecrets(TAG, { TURNSTILE_SECRET_KEY, RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL });
  if ('response' in env) return env.response;
  const secrets = env.secrets;

  const verified = await verifyTurnstile({
    tag: TAG,
    secret: secrets.TURNSTILE_SECRET_KEY,
    token,
    action: TURNSTILE_ACTION,
    ip: request.headers.get('CF-Connecting-IP'),
  });
  if (!verified) return json(403, { error: 'verification_failed' });

  const sent = await sendEmail(TAG, secrets.RESEND_API_KEY, {
    from: secrets.CONTACT_FROM_EMAIL,
    to: secrets.CONTACT_TO_EMAIL,
    replyTo: email,
    ...linkedinNoticeEmail({ firstName, email, linkedin }),
  });
  if (!sent) return json(502, { error: 'send_failed' });
  return json(200, { ok: true });
};

export const ALL: APIRoute = methodNotAllowed;
