import type { APIRoute } from 'astro';
import {
  CONTACT_FROM_EMAIL,
  CONTACT_TO_EMAIL,
  FIRECRAWL_API_KEY,
  RESEND_API_KEY,
  TAVILY_API_KEY,
  TURNSTILE_SECRET_KEY,
} from 'astro:env/server';
import { emailDomain, isPersonalEmailDomain, partnerRequest } from '@/lib/partner-schema';
import { invalidBody, json, methodNotAllowed, readJson, requireSecrets } from '@/lib/server/http';
import { sendEmail } from '@/lib/server/email';
import { researchFirm, type FirmResearch } from '@/lib/server/firm-research';
import { accountLinkEmail, onboardingNoticeEmail, type OnboardingOutcome } from '@/lib/server/partner-email';
import { verifyTurnstile } from '@/lib/server/turnstile';
import { enforceRateLimit } from '@/lib/server/rate-limit';

// One of the on-demand routes (with /api/contact and the admin and signing routes). Everything else on the
// site is prerendered.
export const prerender = false;

const TAG = 'partner';
// Must match the `action` the widget is rendered with (see partner.astro).
const TURNSTILE_ACTION = 'partner';

// Where the account email sends a confirmed broker. A stand-in: the page there says accounts are on
// their way, and the link carries no token because there is nothing yet for one to unlock.
const ACCOUNT_PATH = '/partner/create-account';

// Onboarding without a person in the loop. Every address gets one of three answers, which the page
// turns into a screen (partner.astro):
//   personal    a free mailbox (gmail.com, ...): nothing to research, the team gets in touch. The
//               page then offers an optional LinkedIn link, sent on by /api/partner/linkedin.
//   confirmed   the website at the email's domain, or the web around it, reads as business
//               funding (src/lib/server/firm-research.ts, graded loosely on purpose): the broker
//               is emailed the account link.
//   review      nothing confirmed the firm, or a vendor or the link email failed: the team gets in
//               touch. Research never fails the request; it only decides who acts next.
// The team inbox hears about every submission, with whatever the research found.
export const POST: APIRoute = async ({ request, url }) => {
  // First thing, so a rejected client never costs a siteverify, a scrape or a Resend call.
  const limited = await enforceRateLimit(TAG, request);
  if (limited) return limited;

  const read = await readJson(request);
  if ('response' in read) return read.response;
  // The form runs friendly checks client-side, but anyone can POST here directly.
  const parsed = partnerRequest.safeParse(read.payload);
  if (!parsed.success) return invalidBody(parsed.error);
  const { firstName, email, token } = parsed.data;

  // Shares the contact inbox and sender identity; there's only one team address configured. The
  // research keys aren't required: without them a firm simply isn't confirmed, and the team follows up.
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

  const domain = emailDomain(email);
  let outcome: OnboardingOutcome;
  let research: FirmResearch | null = null;
  let linkFailed = false;

  if (domain && isPersonalEmailDomain(domain)) {
    outcome = 'personal';
  } else if (!domain) {
    // The schema accepted the address but its domain isn't a public hostname: nothing to research.
    outcome = 'review';
  } else {
    research = await researchFirm(domain, { firecrawl: FIRECRAWL_API_KEY, tavily: TAVILY_API_KEY });
    outcome = research.confirmed ? 'confirmed' : 'review';
    if (research.confirmed) {
      const sent = await sendEmail(TAG, secrets.RESEND_API_KEY, {
        from: secrets.CONTACT_FROM_EMAIL,
        to: email,
        replyTo: secrets.CONTACT_TO_EMAIL,
        ...accountLinkEmail({ firstName, domain, link: `${url.origin}${ACCOUNT_PATH}` }),
      });
      if (!sent) {
        outcome = 'review';
        linkFailed = true;
      }
    }
  }

  const noticed = await sendEmail(TAG, secrets.RESEND_API_KEY, {
    from: secrets.CONTACT_FROM_EMAIL,
    to: secrets.CONTACT_TO_EMAIL,
    replyTo: email,
    ...onboardingNoticeEmail({ firstName, email, domain, outcome, research, linkFailed }),
  });
  // Without the notice a personal or unconfirmed broker reaches nobody, so that's a failed submission
  // they can retry. A confirmed broker already has their link; a lost notice is only logged.
  if (!noticed && outcome !== 'confirmed') return json(502, { error: 'send_failed' });
  return json(200, { ok: true, outcome });
};

export const ALL: APIRoute = methodNotAllowed;
