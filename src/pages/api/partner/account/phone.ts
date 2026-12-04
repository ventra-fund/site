import type { APIRoute } from 'astro';
import { CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL, RESEND_API_KEY } from 'astro:env/server';
import { formatUsPhone } from '@/lib/partner-account';
import { phoneRequest } from '@/lib/partner-account-schema';
import { savePartnerPhone } from '@/lib/server/auth';
import { sendEmail } from '@/lib/server/email';
import { invalidBody, json, methodNotAllowed, readJson } from '@/lib/server/http';
import { phoneNoticeEmail } from '@/lib/server/partner-email';

// A partner's best number to call (/partner/setup, the optional last step). Stored on their user
// in E.164, and passed to the team inbox, which is where the team will look for it until the
// admin pages list partners. Signed-in partners only (src/middleware.ts).
export const prerender = false;

const TAG = 'partner-phone';

export const POST: APIRoute = async ({ request, locals }) => {
  const { user } = locals.partnerSession!;
  const read = await readJson(request);
  if ('response' in read) return read.response;
  const parsed = phoneRequest.safeParse(read.payload);
  if (!parsed.success) return invalidBody(parsed.error);
  const { phone } = parsed.data;

  try {
    await savePartnerPhone(user.id, phone);
  } catch (err) {
    console.error(`[${TAG}] save failed`, err);
    return json(500, { error: 'failed' });
  }

  // The number is saved either way; a lost notice is only logged.
  if (RESEND_API_KEY && CONTACT_FROM_EMAIL && CONTACT_TO_EMAIL) {
    await sendEmail(TAG, RESEND_API_KEY, {
      from: CONTACT_FROM_EMAIL,
      to: CONTACT_TO_EMAIL,
      replyTo: user.email,
      ...phoneNoticeEmail({ name: user.name, email: user.email, phone: formatUsPhone(phone) }),
    });
  } else {
    console.error(`[${TAG}] email secrets missing; the team wasn't told about a saved number`);
  }
  return json(200, { ok: true, phone: formatUsPhone(phone) });
};

export const ALL: APIRoute = methodNotAllowed;
