import { z } from 'astro/zod';
import freeEmailDomains from 'free-email-domains';
import { emailAddress, singleLine, turnstileToken } from './message-schema';

// The onboarding form's rules, enforced by the /api/partner endpoint. Server-only: the page relies
// on the browser's own checks for friendly errors, so zod (and the domain list below) stay out of
// the client bundle.

// Consumer webmail providers (gmail.com, yahoo.com, ...). Onboarding is gated on a professional
// email, so anyone typing one of these gets a friendly nudge instead of a silent accept.
const FREE_EMAIL_DOMAINS = new Set(freeEmailDomains);

function isProfessionalEmail(email: string): boolean {
  const domain = email.split('@')[1]?.toLowerCase();
  return !!domain && !FREE_EMAIL_DOMAINS.has(domain);
}

/** The JSON body POSTed to /api/partner. */
export const partnerRequest = z.object({
  firstName: singleLine('first name', 100),
  email: emailAddress.refine(isProfessionalEmail, { message: 'Please use your professional email address.' }),
  token: turnstileToken,
});

export type PartnerRequest = z.infer<typeof partnerRequest>;
