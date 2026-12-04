import type { APIRoute } from 'astro';
import { CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL, RESEND_API_KEY, TURNSTILE_SECRET_KEY } from 'astro:env/server';
import { partnerRequest } from '@/lib/partner-schema';
import { escapeHtml } from '@/lib/sanitize';
import { invalidBody, json, methodNotAllowed, readJson, requireSecrets } from '@/lib/server/http';
import { sendEmail } from '@/lib/server/email';
import { verifyTurnstile } from '@/lib/server/turnstile';
import { enforceRateLimit } from '@/lib/server/rate-limit';

// One of the on-demand routes (with /api/contact and the admin and signing routes). Everything else on the
// site is prerendered.
export const prerender = false;

const TAG = 'partner';
// Must match the `action` the widget is rendered with (see partner.astro).
const TURNSTILE_ACTION = 'partner';

export const POST: APIRoute = async ({ request }) => {
  // First thing, so a rejected client never costs a siteverify or Resend call.
  const limited = await enforceRateLimit(TAG, request);
  if (limited) return limited;

  const read = await readJson(request);
  if ('response' in read) return read.response;
  // The form runs friendly checks client-side, but anyone can POST here directly.
  const parsed = partnerRequest.safeParse(read.payload);
  if (!parsed.success) return invalidBody(parsed.error);
  const { firstName, email, token } = parsed.data;

  // Shares the contact inbox and sender identity; there's only one team address configured.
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
    subject: `New onboarding: ${firstName}`,
    html: `<p><strong>First name:</strong> ${escapeHtml(firstName)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p>`,
    text: `First name: ${firstName}\nEmail: ${email}`,
  });
  if (!sent) return json(502, { error: 'send_failed' });
  return json(200, { ok: true });
};

export const ALL: APIRoute = methodNotAllowed;
