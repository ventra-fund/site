import { defineMiddleware } from 'astro:middleware';
import type { APIContext } from 'astro';
import { json } from '@/lib/server/http';
import { applySecurityHeaders } from '@/lib/server/security-headers';

// One guard for everything behind sign-in, so a new page or endpoint can't forget it. Pages
// redirect to their sign-in page, APIs answer 401, and the session is handed to the route on
// `locals`. Prerendered pages never reach here with a guarded path.
//   admin     /admin/* (except its sign-in page) and /api/admin/*; the session is re-checked
//             against the ADMIN_EMAILS allowlist; `locals.adminSession`
//   partner   the ISO portal (/partner/setup, /partner/portal) and /api/partner/account/*; any
//             signed-in user but an admin; `locals.partnerSession`. The onboarding form and its
//             APIs (/partner, /api/partner, /api/partner/linkedin), the sign-in page and the
//             account link's landing page stay public.

const ADMIN_PAGE = /^\/admin(\/|$)/;
const ADMIN_API = /^\/api\/admin(\/|$)/;
const ADMIN_SIGN_IN = /^\/admin\/sign-in\/?$/;

const PARTNER_PAGE = /^\/partner\/(setup|portal)\/?$/;
const PARTNER_API = /^\/api\/partner\/account(\/|$)/;

/** Marks a signed-in response: never cached, never indexed. */
function privateResponse(response: Response): Response {
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

async function guard(context: APIContext, next: () => Promise<Response>): Promise<Response> {
  const path = context.url.pathname;

  const isAdminPage = ADMIN_PAGE.test(path) && !ADMIN_SIGN_IN.test(path);
  const isAdminApi = ADMIN_API.test(path);
  if (isAdminPage || isAdminApi) {
    // Loaded here so the public routes, which all pass through this middleware, never pull in auth.
    const { getAdminSession } = await import('@/lib/server/auth');
    const session = await getAdminSession(context.request.headers);
    if (!session) return isAdminApi ? json(401, { error: 'unauthorized' }) : context.redirect('/admin/sign-in');
    context.locals.adminSession = session;
    return privateResponse(await next());
  }

  const isPartnerPage = PARTNER_PAGE.test(path);
  const isPartnerApi = PARTNER_API.test(path);
  if (isPartnerPage || isPartnerApi) {
    const { getPartnerSession } = await import('@/lib/server/auth');
    const session = await getPartnerSession(context.request.headers);
    if (!session) return isPartnerApi ? json(401, { error: 'unauthorized' }) : context.redirect('/partner/login');
    context.locals.partnerSession = session;
    return privateResponse(await next());
  }

  return next();
}

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await guard(context, next);
  // Everything the Worker answers gets the security headers here, since public/_headers only
  // reaches static files. Not under `pnpm dev`, whose inline scripts the CSP would block (and
  // where _headers isn't applied either).
  return import.meta.env.PROD ? applySecurityHeaders(response) : response;
});
