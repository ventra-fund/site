// Firm research for the onboarding form (/api/partner): does the business behind a broker's work
// email look like it works in business funding? Two steps, the second only when the first didn't
// confirm:
//   1. Firecrawl scrapes the homepage at the email's domain.
//   2. Tavily searches the web for the domain, and only results tied to the firm count.
// The text is graded against an industry word list, and the grading is deliberately loose: one
// clear industry term (or two loose ones) confirms. A "no" is never final either: it routes the
// broker to a person, the same as a personal email does. Adapted from the much stricter pipeline
// in the Funded Experts repo (src/lib/broker-research/), which scores firms for auto-approval.
//
// No Astro imports, so the module runs under plain Node for a live check against real domains.
// No generative model anywhere: scraped text is only ever matched against fixed words, so a page
// written to talk a model into anything has nothing to talk to.

export type ResearchSource = 'website' | 'search';

export interface FirmResearch {
  confirmed: boolean;
  /** Industry terms in the evidence that confirmed, or in the best attempt when nothing did. */
  terms: string[];
  /** Where the confirming evidence came from; null when nothing confirmed. */
  source: ResearchSource | null;
  evidenceUrl: string | null;
  /** One line per step for the team email: what was tried and what came back. */
  notes: string[];
}

export interface ResearchKeys {
  firecrawl?: string;
  tavily?: string;
}

// ── Grading ──────────────────────────────────────────────────────────────────

// Any one of these confirms on its own. Written lowercase without hyphens (the text is folded the
// same way); a trailing plural "s" always matches too.
const STRONG_TERMS = [
  'merchant cash advance', 'cash advance', 'mca', 'merchant funding',
  'revenue based financing', 'revenue based funding', 'working capital',
  'business funding', 'business financing', 'business loan', 'business lending', 'business capital',
  'small business funding', 'small business loan', 'small business lending', 'small business financing',
  'line of credit', 'equipment financing', 'equipment finance', 'equipment leasing',
  'invoice factoring', 'factoring', 'accounts receivable financing', 'sba loan', 'term loan', 'bridge loan',
  'commercial lending', 'commercial lender', 'commercial finance', 'commercial financing', 'commercial loan',
  'alternative financing', 'alternative lending', 'alternative funding',
  'factor rate', 'holdback', 'iso program', 'independent sales organization', 'syndication',
  'deal submission', 'submit a deal', 'submit deals', 'lender network', 'funding partner', 'broker program',
];

// Half weight: two of them confirm. Words the industry uses that plenty of other sites use too.
const WEAK_TERMS = [
  'iso', 'broker', 'funding', 'financing', 'lending', 'lender', 'loan', 'capital', 'funder',
  'underwriting', 'commission', 'merchant services', 'credit card processing', 'payment processing',
  'bank statements', 'get funded', 'fund your business', 'small business', 'referral partner',
];

// Any one of these and the text can't confirm, whatever else it says: a parked or for-sale domain
// (whose page is often stuffed with finance keywords), or a throwaway-email provider's own site.
const VETO_TERMS = [
  'domain is for sale', 'domain may be for sale', 'buy this domain', 'parked domain', 'domain parking',
  'temporary email', 'disposable email', 'temp mail', 'throwaway email', 'burner email',
];

const CONFIRM_WEIGHT = 1;
const STRONG_WEIGHT = 1;
const WEAK_WEIGHT = 0.5;

/** Page text past this is ignored: a 200 KB keyword-stuffed page is an attack and a CPU bill. */
const MAX_TEXT_CHARS = 30_000;

const REGEX_SPECIALS = /[.*+?^${}()|[\]\\]/g;

/**
 * A whole-word, plural-tolerant pattern for one term. "iso" alone is also the prefix of every
 * standards badge (ISO 9001, ISO/IEC 27001), and that sense is always followed by a number, so a
 * following digit rules the match out; "iso program", "isos" and "sub-iso" still match.
 */
function termPattern(term: string): RegExp {
  const body = term.replace(REGEX_SPECIALS, '\\$&').replace(/ /g, '\\s+');
  const notStandard = term === 'iso' ? String.raw`(?!(?:\/iec)?[\s:]*\d)` : '';
  return new RegExp(`(?<![a-z0-9])${body}s?(?![a-z0-9])${notStandard}`);
}

const compile = (terms: string[]) => terms.map((term) => ({ term, re: termPattern(term) }));
const STRONG = compile(STRONG_TERMS);
const WEAK = compile(WEAK_TERMS);
const VETO = compile(VETO_TERMS);

/** Lowercase page text with markdown and URLs reduced to their words, hyphens to spaces. */
export function foldText(raw: string): string {
  return raw
    .slice(0, MAX_TEXT_CHARS * 2)
    .toLowerCase()
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u2010-\u2015-]/g, ' ')
    .replace(/[#*_`>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_CHARS);
}

export interface Grade {
  confirmed: boolean;
  weight: number;
  terms: string[];
  veto: string | null;
}

/** Grade folded text. Presence, not count: saying "funding" forty times weighs the same as once. */
export function gradeText(folded: string): Grade {
  const veto = VETO.find(({ re }) => re.test(folded))?.term ?? null;
  const strong = STRONG.filter(({ re }) => re.test(folded)).map(({ term }) => term);
  const weak = WEAK.filter(({ re }) => re.test(folded)).map(({ term }) => term);
  const weight = strong.length * STRONG_WEIGHT + weak.length * WEAK_WEIGHT;
  return { confirmed: !veto && weight >= CONFIRM_WEIGHT, weight, terms: [...strong, ...weak], veto };
}

// ── Step 1: the firm's own website (Firecrawl) ──────────────────────────────

const FIRECRAWL_URL = 'https://api.firecrawl.dev/v2/scrape';
const FIRECRAWL_PAGE_TIMEOUT_MS = 15_000;

interface FirecrawlResponse {
  success?: boolean;
  error?: string;
  data?: {
    markdown?: string;
    metadata?: { title?: string; description?: string; statusCode?: number; url?: string; sourceURL?: string };
  };
}

async function scrapeHomepage(domain: string, apiKey: string): Promise<{ text: string; url: string } | { error: string }> {
  try {
    const res = await fetch(FIRECRAWL_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: `https://${domain}`,
        formats: ['markdown'],
        // The whole page, navigation and footer included: "ISO program" or "Merchant cash advance"
        // is as likely to be a menu item as a line in the main copy.
        onlyMainContent: false,
        timeout: FIRECRAWL_PAGE_TIMEOUT_MS,
      }),
      // Outlives the page timeout so Firecrawl gets to report its own failure first.
      signal: AbortSignal.timeout(FIRECRAWL_PAGE_TIMEOUT_MS + 10_000),
    });
    const body = (await res.json().catch(() => null)) as FirecrawlResponse | null;
    if (!res.ok || !body?.success) {
      // Firecrawl's errors run to a paragraph; the first sentence names the cause.
      const reason = body?.error?.split(/(?<=\.)\s/)[0].slice(0, 160);
      return { error: `HTTP ${res.status}${reason ? `: ${reason}` : ''}` };
    }
    const meta = body.data?.metadata ?? {};
    if (typeof meta.statusCode === 'number' && meta.statusCode >= 400) return { error: `the site answered HTTP ${meta.statusCode}` };
    const text = [meta.title, meta.description, body.data?.markdown].filter((s) => typeof s === 'string').join('\n');
    if (!text.trim()) return { error: 'the site served no readable text' };
    return { text, url: meta.url ?? meta.sourceURL ?? `https://${domain}` };
  } catch (err) {
    return { error: err instanceof Error && err.name === 'TimeoutError' ? 'timed out' : 'unreachable' };
  }
}

// ── Step 2: the open web (Tavily) ───────────────────────────────────────────

const TAVILY_URL = 'https://api.tavily.com/search';
const TAVILY_TIMEOUT_MS = 12_000;

interface TavilyResponse {
  results?: { title?: string; url?: string; content?: string }[];
}

/**
 * Whether a search result is about this firm rather than the industry at large: it's on the
 * firm's own site, or it names the domain or the firm (the domain's first label, matched with the
 * page's spaces removed so "Acme Capital" counts for acmecapital.com).
 */
export function aboutFirm(result: { url: string; text: string }, domain: string): boolean {
  let host = '';
  try {
    host = new URL(result.url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    // An unparseable URL can still name the firm in its text.
  }
  if (host === domain || host.endsWith(`.${domain}`)) return true;
  const text = result.text.toLowerCase();
  if (text.includes(domain)) return true;
  const label = domain.split('.')[0];
  return label.length >= 5 && text.replace(/[^a-z0-9]/g, '').includes(label.replace(/[^a-z0-9]/g, ''));
}

async function searchWeb(domain: string, apiKey: string): Promise<{ results: { url: string; text: string }[] } | { error: string }> {
  try {
    const res = await fetch(TAVILY_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      // The bare domain, no industry words: adding them pulls in lenders' articles ABOUT the firm
      // ("Roto-Rooter franchise loans"), which read as funding vocabulary naming the firm.
      body: JSON.stringify({ query: domain, search_depth: 'basic', max_results: 8 }),
      signal: AbortSignal.timeout(TAVILY_TIMEOUT_MS),
    });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const body = (await res.json().catch(() => null)) as TavilyResponse | null;
    const results = (body?.results ?? [])
      .filter((r) => typeof r?.url === 'string')
      .map((r) => ({ url: r.url as string, text: `${r.title ?? ''}\n${r.content ?? ''}` }));
    return { results };
  } catch (err) {
    return { error: err instanceof Error && err.name === 'TimeoutError' ? 'timed out' : 'unreachable' };
  }
}

// ── The two steps together ──────────────────────────────────────────────────

/** `domain` must already be a validated hostname (see emailDomain in src/lib/partner-schema.ts). */
export async function researchFirm(domain: string, keys: ResearchKeys): Promise<FirmResearch> {
  const notes: string[] = [];
  let bestTerms: string[] = [];

  if (keys.firecrawl) {
    const page = await scrapeHomepage(domain, keys.firecrawl);
    if ('error' in page) {
      notes.push(`Website: couldn't read https://${domain} (${page.error}).`);
    } else {
      const grade = gradeText(foldText(page.text));
      bestTerms = grade.terms;
      if (grade.confirmed) {
        notes.push(`Website: ${page.url} mentions ${grade.terms.join(', ')}.`);
        return { confirmed: true, terms: grade.terms, source: 'website', evidenceUrl: page.url, notes };
      }
      notes.push(
        grade.veto
          ? `Website: ${page.url} reads as "${grade.veto}".`
          : `Website: ${page.url} ${grade.terms.length ? `only mentions ${grade.terms.join(', ')}` : 'mentions no industry terms'}.`,
      );
    }
  } else {
    notes.push('Website: not checked (FIRECRAWL_API_KEY is not set).');
  }

  if (keys.tavily) {
    const search = await searchWeb(domain, keys.tavily);
    if ('error' in search) {
      notes.push(`Web search: failed (${search.error}).`);
    } else {
      const related = search.results.filter((r) => aboutFirm(r, domain));
      for (const r of related) {
        const grade = gradeText(foldText(r.text));
        if (grade.terms.length > bestTerms.length) bestTerms = grade.terms;
        if (grade.confirmed) {
          notes.push(`Web search: ${r.url} mentions ${grade.terms.join(', ')}.`);
          return { confirmed: true, terms: grade.terms, source: 'search', evidenceUrl: r.url, notes };
        }
      }
      notes.push(`Web search: ${search.results.length} results, ${related.length} about the firm, none confirming.`);
    }
  } else {
    notes.push('Web search: not run (TAVILY_API_KEY is not set).');
  }

  return { confirmed: false, terms: bestTerms, source: null, evidenceUrl: null, notes };
}
