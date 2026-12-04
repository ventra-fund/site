import { z } from 'astro/zod';
import freeEmailDomains from 'free-email-domains';
import { emailAddress, singleLine, turnstileToken } from './message-schema';

// The onboarding form's rules, enforced by the /api/partner endpoint. Server-only: the page relies
// on the browser's own checks for friendly errors, so zod (and the domain list below) stay out of
// the client bundle.

/** The JSON body POSTed to /api/partner. Any address is accepted; what it is decides what happens next. */
export const partnerRequest = z.object({
  firstName: singleLine('first name', 100),
  email: emailAddress,
  token: turnstileToken,
});

export type PartnerRequest = z.infer<typeof partnerRequest>;

/**
 * A LinkedIn link as typed or pasted ("linkedin.com/in/jo", with or without https:// or www.),
 * rebuilt as https://www.linkedin.com/<path>, or null when it isn't one. Rebuilding from the path
 * alone drops tracking parameters and any credentials, and only linkedin.com and its subdomains
 * pass, so the link the team clicks can't be pointed anywhere else.
 */
export function normalizeLinkedIn(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.hostname !== 'linkedin.com' && !url.hostname.endsWith('.linkedin.com')) return null;
  const path = url.pathname.replace(/\/+$/, '');
  // The bare homepage names nobody.
  return path ? `https://www.linkedin.com${path}` : null;
}

/**
 * The JSON body POSTed to /api/partner/linkedin: the optional follow-up a broker who onboarded
 * with a personal email can send. Name and email repeat what they just submitted.
 */
export const linkedinRequest = z.object({
  firstName: singleLine('first name', 100),
  email: emailAddress,
  linkedin: z
    .string()
    .trim()
    .max(300, 'That link is too long.')
    .refine((s) => normalizeLinkedIn(s) !== null, 'Please enter your LinkedIn profile link, like linkedin.com/in/your-name.')
    .transform((s) => normalizeLinkedIn(s) as string),
  token: turnstileToken,
});

// Consumer webmail providers (gmail.com, yahoo.com, ...), the HubSpot-derived list. A broker
// writing from one of these is contacted by the team instead of having a firm researched: the
// domain says nothing about where they work. (Funded Experts also loads the 120k-entry
// disposable-email-domains list; parsing it costs more than the Workers Free plan's 10 ms of CPU
// per request, and a throwaway provider's own website never reads as a funding firm anyway.)
const FREE_EMAIL_DOMAINS = new Set(freeEmailDomains);

// A public hostname: dot-separated labels and a letters-only (or punycode) top-level domain, so an
// IP literal or a bare "localhost" never reaches the research step.
const HOSTNAME = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

/** The address's domain, lowercased, or null when it isn't a public hostname. */
export function emailDomain(email: string): string | null {
  const domain = email.slice(email.lastIndexOf('@') + 1).toLowerCase().replace(/\.+$/, '');
  return HOSTNAME.test(domain) ? domain : null;
}

/**
 * Whether a domain belongs to a free mailbox provider. Walks up through the parent domains so a
 * provider's subdomain (mail.yahoo.co.uk) matches too; matching is by whole labels, so
 * "notgmail.com" never trips over "gmail.com".
 */
export function isPersonalEmailDomain(domain: string): boolean {
  const labels = domain.split('.');
  for (let i = 0; i <= labels.length - 2; i++) {
    if (FREE_EMAIL_DOMAINS.has(labels.slice(i).join('.'))) return true;
  }
  return false;
}
