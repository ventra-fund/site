import type { APIRoute } from 'astro';
import { methodNotAllowed } from '@/lib/server/http';
import { stubReply } from '@/lib/server/syndicate-stub';

// Stub for /syndicate/forgot-password: accepts every request after the usual wait and sends nothing
// (there are no syndicate accounts to reset). The page's reply only claims a link went out "if an
// account uses that email", which stays true.
export const prerender = false;

export const POST: APIRoute = ({ request }) => stubReply(request, 200, { ok: true });

export const ALL: APIRoute = methodNotAllowed;
