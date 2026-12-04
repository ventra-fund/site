import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { magicLink } from 'better-auth/plugins/magic-link';
import { twoFactor } from 'better-auth/plugins/two-factor';
import {
  ADMIN_EMAILS,
  BETTER_AUTH_SECRET,
  BETTER_AUTH_URL,
  CONTACT_FROM_EMAIL,
  CONTACT_TO_EMAIL,
  RESEND_API_KEY,
} from 'astro:env/server';
import { AUTHENTICATOR_ISSUER, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/partner-account';
import { getBinding, runInBackground } from './bindings';
import { sendEmail } from './email';
import { accountLinkEmail } from './partner-email';
import { createPasswordHasher } from './password-hash';

// Sign-in for two kinds of user, one Better Auth instance. Users, sessions, codes, authenticator
// secrets and rate-limit counters live in the AUTH_DB D1 database (schema in migrations/). D1 only
// exists inside the Worker, so under `astro dev` there is no auth at all; use `pnpm build && pnpm
// preview`.
//
// Admins (/admin): email one-time codes (the emailOTP plugin), limited to the addresses in
// ADMIN_EMAILS. The allowlist is checked three times: no code is emailed to an address outside it,
// no user can be created for one (except a partner, below), and /admin re-checks the signed-in
// email on every request, so removing an address locks it out at once rather than when its session
// expires. Sign-in itself isn't pre-screened: every address gets the same answers (a code is stored
// either way, only admins are sent it), so the endpoints don't reveal which emails are admins.
//
// Partners (ISOs, /partner/*): an account starts from the link /api/partner emails once a broker's
// firm is confirmed (sendAccountLink, the magicLink plugin). The link signs them in once, and they
// set a password (/partner/setup); from then on they sign in with it at /partner/login, plus an
// authenticator code if they turned one on (the twoFactor plugin). They can delete their account
// from /partner/portal (/api/partner/account/delete). Admin addresses never become partners, so
// admin sign-in stays code-only.

const TAG = 'auth';

/** The only Better Auth endpoints reachable from outside; the catch-all route 404s the rest. */
export const AUTH_PATHS = new Set([
  // Admins
  '/email-otp/send-verification-otp',
  '/sign-in/email-otp',
  // Partners: the account link, password sign-in, and the authenticator app
  '/magic-link/verify',
  '/sign-in/email',
  '/two-factor/enable',
  '/two-factor/verify-totp',
  '/two-factor/verify-backup-code',
  // Everyone
  '/get-session',
  '/sign-out',
]);

const MAGIC_LINK_VERIFY = '/magic-link/verify';

// Every host the Worker answers on: production, the Workers previews (<branch>-site.ventrafund.workers.dev)
// and local `pnpm preview` (whatever port it lands on). Better Auth works out its own URL per
// request from the Host header, refusing any host not listed here. A fixed BETTER_AUTH_URL can't
// serve all of them, and with none at all Better Auth only knows its URL inside its HTTP handler:
// a direct `auth.api` call (sendAccountLink below) then had no URL and threw "Invalid URL string".
const AUTH_HOSTS = ['ventrafund.com', 'www.ventrafund.com', '*.ventrafund.workers.dev', 'localhost:*', '127.0.0.1:*'];

/** How long an account link works, in hours (said in the email too). */
const ACCOUNT_LINK_HOURS = 48;
/**
 * Where the account link lands: a page that only signs in once the broker presses Continue. With
 * the trailing slash, which is where a prerendered page is served, so the token never rides a redirect.
 */
const ACCOUNT_LINK_PATH = '/partner/create-account/';

const allowlist = () =>
  new Set(
    (ADMIN_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );

export const isAdminEmail = (email: string) => allowlist().has(email.trim().toLowerCase());

async function sendOtp(email: string, otp: string) {
  if (!RESEND_API_KEY || !CONTACT_FROM_EMAIL) {
    console.error(`[${TAG}] RESEND_API_KEY or CONTACT_FROM_EMAIL missing; sign-in code not sent`);
    return;
  }
  await sendEmail(TAG, RESEND_API_KEY, {
    from: CONTACT_FROM_EMAIL,
    to: email,
    subject: `Your Ventra Fund sign-in code: ${otp}`,
    html: `<p>Your sign-in code is:</p><p style="font-size:24px;font-weight:700;letter-spacing:4px">${otp}</p><p>It expires in 5 minutes. If you didn't request it, ignore this email.</p>`,
    text: `Your sign-in code is ${otp}. It expires in 5 minutes. If you didn't request it, ignore this email.`,
  });
}

/** What /api/partner hands the magic-link plugin, which passes it through to sendMagicLink. */
interface AccountLinkMetadata {
  firstName: string;
  origin: string;
}

async function hasPassword(context: { internalAdapter: { findAccounts(userId: string): Promise<{ providerId: string; password?: string | null }[]> } }, userId: string) {
  const accounts = await context.internalAdapter.findAccounts(userId);
  return accounts.some((a) => a.providerId === 'credential' && !!a.password);
}

function createAuth(database: NonNullable<BetterAuthOptions['database']>, secret: string) {
  return betterAuth({
    appName: 'Ventra Fund',
    database,
    secret,
    // Resolved per request against AUTH_HOSTS; the allowed hosts are also the trusted origins for
    // the CSRF check. BETTER_AUTH_URL, when set, only answers for a host outside the list.
    baseURL: { allowedHosts: AUTH_HOSTS, ...(BETTER_AUTH_URL ? { fallback: BETTER_AUTH_URL } : {}) },
    session: {
      expiresIn: 60 * 60 * 24, // a day
      updateAge: 60 * 60, // slid forward at most hourly
    },
    user: {
      additionalFields: {
        // A partner's best number to call (E.164), from /partner/setup. Set only through
        // /api/partner/account/phone, never by the user-update endpoint.
        phone: { type: 'string', required: false, input: false },
      },
      // Partners delete their own account from the portal. The endpoint is server-only (not in
      // AUTH_PATHS) and reached through /api/partner/account/delete, which always sends the
      // password: without one, deleteUser would go ahead on a fresh session alone.
      deleteUser: { enabled: true },
    },
    // Partners only (admins have no password). There's no sign-up form: accounts come from the
    // account link, and the first password is set through /api/partner/account/password.
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      // Peppered PBKDF2 instead of scrypt, to fit the Workers Free CPU budget (see password-hash.ts).
      password: createPasswordHasher(secret),
    },
    rateLimit: {
      enabled: true,
      // In-memory counters would be per isolate; D1 makes them hold across the fleet.
      storage: 'database',
      customRules: {
        '/email-otp/send-verification-otp': { window: 60, max: 3 },
        '/sign-in/email-otp': { window: 60, max: 5 },
        // Behind Turnstile too (src/pages/api/auth/[...all].ts). Ten a minute leaves room for a
        // shared office connection; the twoFactor plugin caps its own endpoints at 3 per 10 s.
        '/sign-in/email': { window: 60, max: 10 },
      },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
      // The code email goes out after the response, so an allowlisted address answers no slower
      // than any other (no telling which addresses are admins by timing).
      backgroundTasks: { handler: (promise) => void runInBackground(promise) },
    },
    databaseHooks: {
      user: {
        create: {
          // Admins come from the allowlist. Anyone else only through an account link, which only
          // /api/partner issues, and only for a confirmed firm (the endpoint that issues links isn't
          // reachable over HTTP). So a sign-in with any other address never produces a user.
          before: async (user, ctx) => (isAdminEmail(user.email) || ctx?.path === MAGIC_LINK_VERIFY ? { data: user } : false),
        },
      },
      session: {
        create: {
          // The twoFactor plugin only steps in on password sign-in, so a sign-in link would walk
          // past an authenticator app. Links therefore only work for accounts that have no password
          // yet (and so no authenticator), and never for an admin address. A refused link sends
          // the broker back to /partner/create-account with an error.
          before: async (session, ctx) => {
            if (ctx?.path !== MAGIC_LINK_VERIFY) return;
            const user = await ctx.context.internalAdapter.findUserById(session.userId);
            if (!user || isAdminEmail(user.email)) return false;
            if (await hasPassword(ctx.context, session.userId)) return false;
          },
        },
      },
    },
    plugins: [
      emailOTP({
        allowedAttempts: 3,
        expiresIn: 300,
        storeOTP: 'hashed',
        async sendVerificationOTP({ email, otp, type }) {
          // Everything else (verification, password reset) is unused; answer the same way for
          // every address and only actually send to admins.
          if (type !== 'sign-in' || !isAdminEmail(email)) return;
          await sendOtp(email, otp);
        },
      }),
      magicLink({
        expiresIn: ACCOUNT_LINK_HOURS * 60 * 60,
        // Only a hash is stored, so the AUTH_DB rows can't be replayed as live links.
        storeToken: 'hashed',
        // Awaited by the plugin, so a failed send surfaces in sendAccountLink below.
        async sendMagicLink({ email, token, metadata }) {
          const { firstName, origin } = metadata as unknown as AccountLinkMetadata;
          if (!RESEND_API_KEY || !CONTACT_FROM_EMAIL) throw new Error('RESEND_API_KEY or CONTACT_FROM_EMAIL missing');
          // Our own landing page rather than the plugin's verify URL: see ACCOUNT_LINK_PATH.
          const link = new URL(ACCOUNT_LINK_PATH, origin);
          link.searchParams.set('token', token);
          const sent = await sendEmail(TAG, RESEND_API_KEY, {
            from: CONTACT_FROM_EMAIL,
            to: email,
            replyTo: CONTACT_TO_EMAIL,
            ...accountLinkEmail({ firstName, domain: email.slice(email.lastIndexOf('@') + 1).toLowerCase(), link: link.href, hours: ACCOUNT_LINK_HOURS }),
          });
          if (!sent) throw new Error('account link email not sent');
        },
      }),
      twoFactor({
        // The TOTP URI's issuer, which authenticator apps show with the email.
        issuer: AUTHENTICATOR_ISSUER,
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let authPromise: Promise<Auth | null> | undefined;

/** The auth instance, or null when the D1 binding or the secret is missing (fails closed). */
export function getAuth(): Promise<Auth | null> {
  if (authPromise) return authPromise;
  const created = (async () => {
    const db = await getBinding<NonNullable<BetterAuthOptions['database']>>('AUTH_DB');
    if (!db) return null;
    if (!BETTER_AUTH_SECRET) {
      console.error(`[${TAG}] BETTER_AUTH_SECRET missing; sign-in disabled`);
      return null;
    }
    const auth = createAuth(db, BETTER_AUTH_SECRET);
    // Setup (including reading the D1 schema) starts on creation and is shared by every later
    // request in this isolate. A Worker drops a request's unfinished I/O once it responds, which
    // would leave that shared promise pending forever and hang all auth from then on, so it is
    // finished here, inside the creating request, and kept alive by waitUntil even if that
    // request ends first.
    const ready = auth.$context;
    void runInBackground(ready);
    await ready;
    return auth;
  })();
  // A failed setup (say, a D1 hiccup) must not stick for the life of the isolate: the next
  // request starts over.
  created.catch(() => { if (authPromise === created) authPromise = undefined; });
  authPromise = created;
  return created;
}

export type AdminSession = NonNullable<Awaited<ReturnType<typeof getAdminSession>>>;

/** The signed-in admin's session, or null (not signed in, auth unavailable, or no longer allowlisted). */
export async function getAdminSession(headers: Headers) {
  const auth = await getAuth();
  if (!auth) return null;
  const session = await auth.api.getSession({ headers });
  if (!session || !isAdminEmail(session.user.email)) return null;
  return session;
}

export type PartnerSession = NonNullable<Awaited<ReturnType<typeof getPartnerSession>>>;

/** The signed-in partner's session, or null (not signed in, auth unavailable, or an admin address). */
export async function getPartnerSession(headers: Headers) {
  const auth = await getAuth();
  if (!auth) return null;
  const session = await auth.api.getSession({ headers });
  if (!session || isAdminEmail(session.user.email)) return null;
  return session;
}

/** Whether the user has set a password (a partner who arrived by their account link may not have). */
export async function userHasPassword(userId: string): Promise<boolean> {
  const auth = await getAuth();
  if (!auth) return false;
  return hasPassword(await auth.$context, userId);
}

/** Store a partner's best number to call (E.164). */
export async function savePartnerPhone(userId: string, phone: string): Promise<void> {
  const auth = await getAuth();
  if (!auth) throw new Error('auth unavailable');
  await (await auth.$context).internalAdapter.updateUser(userId, { phone });
}

/**
 * Email a confirmed broker their one-time account link (/api/partner). False when it couldn't be
 * sent: auth unavailable (no D1 under `astro dev`), an admin address, or the email failed. The
 * plugin endpoint behind this is server-only here (it isn't in AUTH_PATHS).
 */
export async function sendAccountLink(opts: { email: string; firstName: string; origin: string; headers: Headers }): Promise<boolean> {
  if (isAdminEmail(opts.email)) return false;
  const auth = await getAuth();
  if (!auth) return false;
  const metadata: AccountLinkMetadata = { firstName: opts.firstName, origin: opts.origin };
  try {
    await auth.api.signInMagicLink({
      body: { email: opts.email, name: opts.firstName, metadata: { ...metadata } },
      headers: opts.headers,
    });
    return true;
  } catch (err) {
    console.error(`[${TAG}] account link failed`, err);
    return false;
  }
}
