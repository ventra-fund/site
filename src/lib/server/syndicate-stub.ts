import { json } from './http';

// The syndicate portal doesn't exist yet: /syndicate (sign-in) and /syndicate/forgot-password are
// front-ends only. Their endpoints answer 0.2–1 s after the request arrives, like a real auth check,
// and keep nothing: the email and password are never stored or logged.

const MIN_DELAY_MS = 200;
const MAX_DELAY_MS = 1000;

// Never cached anywhere, never indexed.
const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

export const reply = (status: number, body: Record<string, unknown>) => json(status, body, HEADERS);

/** The request came from a page on this site (Origin, or Referer when a browser sends no Origin). */
export function isSameOrigin(request: Request): boolean {
  const url = new URL(request.url);
  const origin = request.headers.get('Origin');
  const referer = request.headers.get('Referer');
  return origin ? origin === url.origin : !!referer?.startsWith(url.origin + '/');
}

/**
 * Start the clock. The returned wait resolves a random 0.2–1 s after this call, however long the
 * work in between took (a Turnstile check, say), so the total response time stays in that range.
 */
export function startStall(): () => Promise<void> {
  const at = Date.now() + MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS);
  return () => new Promise((resolve) => setTimeout(resolve, Math.max(0, at - Date.now())));
}

/** Refuse other origins; otherwise answer `status` with `body` after the 0.2–1 s wait. Never reads the body. */
export async function stubReply(request: Request, status: number, body: Record<string, unknown>): Promise<Response> {
  if (!isSameOrigin(request)) return reply(403, { error: 'forbidden' });
  await startStall()();
  return reply(status, body);
}
