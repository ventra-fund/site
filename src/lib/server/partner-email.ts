import { escapeHtml } from '@/lib/sanitize';
import type { FirmResearch } from './firm-research';

// The emails behind the onboarding form (/api/partner). Plain and short, like the signing emails:
// the account link is the one most likely to land in spam, so it carries no images or tracking.

interface Email {
  subject: string;
  html: string;
  text: string;
}

const paragraphs = (lines: string[]) => lines.map((l) => `<p>${l}</p>`).join('');

/**
 * To the broker, once their firm is confirmed: the one-time link that creates their account
 * (src/lib/server/auth.ts, sendAccountLink). `hours` is how long the link works.
 */
export function accountLinkEmail(opts: { firstName: string; domain: string; link: string; hours: number }): Email {
  const hello = `Hi ${opts.firstName},`;
  const confirmed = `Thanks for onboarding with Ventra Fund. We confirmed that ${opts.domain} works in business funding, so you can create your official ISO account now.`;
  const expiry = `The link works once, for the next ${opts.hours} hours.`;
  const ignore = "If you didn't fill in our onboarding form, you can ignore this email.";
  return {
    subject: 'Create your Ventra Fund ISO account',
    html: paragraphs([
      escapeHtml(hello),
      escapeHtml(confirmed),
      `<a href="${escapeHtml(opts.link)}">Create your account</a>`,
      escapeHtml(expiry),
      escapeHtml(ignore),
    ]),
    text: [hello, '', confirmed, '', opts.link, '', expiry, '', ignore].join('\n'),
  };
}

/** To the team inbox: the best number to call, given by a partner while setting up their account. */
export function phoneNoticeEmail(opts: { name: string; email: string; phone: string }): Email {
  const { name, email, phone } = opts;
  const who = name || email;
  return {
    subject: `Best number to call: ${who}`,
    html: paragraphs([
      `<strong>Name:</strong> ${escapeHtml(name)}`,
      `<strong>Email:</strong> ${escapeHtml(email)}`,
      `<strong>Best number to call:</strong> ${escapeHtml(phone)}`,
      'They added it while setting up their ISO account.',
    ]),
    text: [`Name: ${name}`, `Email: ${email}`, `Best number to call: ${phone}`, '', 'They added it while setting up their ISO account.'].join('\n'),
  };
}

/** To the team inbox: a partner deleted their ISO account from the portal. */
export function accountDeletedNoticeEmail(opts: { name: string; email: string; phone: string | null }): Email {
  const { name, email, phone } = opts;
  const who = name || email;
  const note = 'They deleted their ISO account from the portal. Their sign-in details are gone; onboarding again would send them a new account link.';
  return {
    subject: `ISO account deleted: ${who}`,
    html: paragraphs([
      `<strong>Name:</strong> ${escapeHtml(name)}`,
      `<strong>Email:</strong> ${escapeHtml(email)}`,
      ...(phone ? [`<strong>Best number to call:</strong> ${escapeHtml(phone)}`] : []),
      escapeHtml(note),
    ]),
    text: [`Name: ${name}`, `Email: ${email}`, ...(phone ? [`Best number to call: ${phone}`] : []), '', note].join('\n'),
  };
}

/** To the team inbox: the LinkedIn link a broker added after onboarding with a personal email. */
export function linkedinNoticeEmail(opts: { firstName: string; email: string; linkedin: string }): Email {
  const { firstName, email, linkedin } = opts;
  return {
    subject: `LinkedIn added: ${firstName} (personal email)`,
    html: paragraphs([
      `<strong>First name:</strong> ${escapeHtml(firstName)}`,
      `<strong>Email:</strong> ${escapeHtml(email)}`,
      `<strong>LinkedIn:</strong> <a href="${escapeHtml(linkedin)}">${escapeHtml(linkedin)}</a>`,
      'They onboarded with a personal email and added this afterwards. Contact them to onboard.',
    ]),
    text: [
      `First name: ${firstName}`,
      `Email: ${email}`,
      `LinkedIn: ${linkedin}`,
      '',
      'They onboarded with a personal email and added this afterwards. Contact them to onboard.',
    ].join('\n'),
  };
}

/**
 * What happened to a submission, as the team needs it:
 *   personal    a free mailbox, so nothing was researched
 *   confirmed   the firm was confirmed and the broker got the account link
 *   review      nothing confirmed the firm, or the account link failed to send
 */
export type OnboardingOutcome = 'personal' | 'confirmed' | 'review';

/** To the team inbox, for every submission: who it was, what the research found, what to do. */
export function onboardingNoticeEmail(opts: {
  firstName: string;
  email: string;
  domain: string | null;
  outcome: OnboardingOutcome;
  research: FirmResearch | null;
  /** True when the firm was confirmed but the account link didn't send. */
  linkFailed: boolean;
}): Email {
  const { firstName, email, domain, outcome, research, linkFailed } = opts;
  const subject = {
    personal: `New onboarding: ${firstName} (personal email)`,
    confirmed: `New onboarding: ${firstName}, ${domain} (confirmed)`,
    review: `New onboarding: ${firstName}${domain ? `, ${domain}` : ''} (contact them)`,
  }[outcome];

  const result = {
    personal: 'Personal email address, so the firm was not researched. Contact them to onboard.',
    confirmed: 'Industry affiliation confirmed. They were emailed the account link.',
    review: linkFailed
      ? 'Industry affiliation confirmed, but the account link failed to send. Contact them to onboard.'
      : 'Industry affiliation not confirmed. Contact them to onboard.',
  }[outcome];

  const notes = research?.notes ?? [];
  return {
    subject,
    html:
      paragraphs([
        `<strong>First name:</strong> ${escapeHtml(firstName)}`,
        `<strong>Email:</strong> ${escapeHtml(email)}`,
        escapeHtml(result),
      ]) + (notes.length ? `<p><strong>Research:</strong></p><ul>${notes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>` : ''),
    text: [
      `First name: ${firstName}`,
      `Email: ${email}`,
      '',
      result,
      ...(notes.length ? ['', 'Research:', ...notes.map((n) => `- ${n}`)] : []),
    ].join('\n'),
  };
}
