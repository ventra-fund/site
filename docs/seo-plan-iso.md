# SEO and AI-search plan for the ISO-only site

Written 2026-12-07. Replaces the page list in [seo-aeo-content-plan.md](seo-aeo-content-plan.md) (2026-11-10), which was researched for merchants, eleven days before the site went ISO-only. That plan's technical section still applies and none of it has shipped; this plan carries it forward.

**Sources:** live requests to ventrafund.com, the repo, Serpstat (US Google volumes, Dec 2026), Firecrawl, Tavily and Exa searches, Cloudflare docs, and what was built for SEO in `~/Projects/capital/fundedexperts` and `~/Projects/startups/essential-elegance`.

## Status (updated 2026-12-07)

| Item | Status |
|---|---|
| Phase 1, repo work | Active. 1.1 (the 307s) and 1.2 (workers.dev) are done in `wrangler.jsonc`, live from the next deploy |
| Phase 2, dashboards and accounts | Active |
| 3.1, the entity sentence | Active: Phase 1 uses it (schema, home description, `llms.txt`) |
| 3.2, directory listings (Fundara and the rest) | Deferred to a deliberately later stage |
| 3.3, LinkedIn company page | Deferred |
| 3.4, communities | Waits on D3 |
| 4.1, retitling existing pages | Active (done with 1.3) |
| 4.2, new articles | Deferred to a later plan |
| Phase 5, "How did you hear about us?" on /partner | After the directory listings are live |
| D3, the public face | **Paused. Remind Nick.** He agrees it matters; 7.4 shows why it should be settled before the site gets visible |
| D1, D2 | Open. D2 is needed for 2.1 |
| D4 | Decide with 3.2 |

---

## 1. Short version

1. **Nothing is indexable in a useful way yet.** No sitemap, no descriptions, no canonical tags, no structured data. Every internal link answers with a 307. A full duplicate of the site is live and indexable at `site.ventrafund.workers.dev`. Fixing all of this is a few days of repo work (Phase 1).
2. **AI tools are describing the old site.** Tavily's index, which many AI agents read, still holds the pre-pivot pages: "Apply For Funding", term loans and lines of credit, "$475M+ in working capital", a leadership page naming "Daniel Reyes, Chief Executive Officer", and placeholder customer testimonials labelled "Verified". Those placeholders were removed in `e484201`, but agents will repeat them until the pages are recrawled. A sitemap, Crawler Hints (IndexNow) and Bing submission are the fastest way to replace them.
3. **ISO search demand is small and easy.** "mca funders" 320/mo at difficulty 2, "mca broker" and "mca brokers" about 1,070/mo combined at difficulty 4–5, "mca iso" 90, "iso agreement" 70. A handful of well-titled pages can rank for all of it. Volume content won't help.
4. **Brokers find funders in directories, not on Google.** Fundara (about 500 funders), Funder Intel (200+), MCA Directory, FundingTracker, Openbook, Fundnode, Elite Funders' ISO-program comparison and deBanked all list funders and are what AI answers quote for "which funders take C paper". Main Capital is on Fundara; Ventra Fund is on none of them. **Getting listed is the biggest single lever** (Phase 3, deferred to a later stage).
5. **Ventra already publishes what those listings want.** /guidelines states credit, time in business and revenue by paper grade, NSF and balance limits, ITIN-only owners, online banks, Puerto Rico, defaults and consolidations. Most funders publish none of that. /our-assurances answers brokers' loudest complaint (backdooring) in writing. The work is making that machine-readable and putting it in front of the directories.
6. **Content: about 6 pages, not 60.** Retitle the existing ISO pages for the words brokers search, then add five articles (how to become an MCA broker, ISO agreement red flags, backdooring, paper grades, state rules for brokers). The articles are deferred to a later plan.

---

## 2. Where the site stands (checked live, 2026-12-07)

| Check | Result | Fix |
|---|---|---|
| `/sitemap.xml`, `/sitemap-index.xml` | 404 | 1.4 |
| `robots.txt` | Cloudflare-managed. Disallows GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Amazonbot and others; `ai-train=no` | 1.5, 2.1, decision D2 |
| GPTBot, ClaudeBot at the edge | 403 (Cloudflare AI-bot block is on) | 2.1, D2 |
| Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot | 307 to the trailing-slash URL, then 200 | 1.1 |
| Internal links (`/guidelines`, `/capital`, `/partner`, ...) | Every one 307s to `/.../` | 1.1 (fixed in config 2026-12-07; live from the next deploy) |
| `<title>` | Home is just "Ventra Fund"; others are "Underwriting guidelines \| Ventra Fund" style, no searched phrase | 4.1 |
| Description, canonical, og:title / og:description / og:url | None on any page | 1.3 |
| JSON-LD | None | 1.7 |
| `/llms.txt` | 404 | 1.9 |
| `site.ventrafund.workers.dev` | Was a full, indexable copy of the site. **Off since 2026-12-07** (404) | Done (1.2) |
| Branch previews (`<branch>-site.ventrafund.workers.dev`) | Cloudflare adds `X-Robots-Tag: noindex`. Fine | none |
| `www.ventrafund.com` | Doesn't resolve | 2.1 |
| `http://` | 301 to https. Fine | none |
| Unknown URL | 404 with the 404 page. Fine | none |
| Retired URLs (`/about/leadership`, `/careers`, retired `/capital/*` products, `/who-we-fund/trucking`, ...) | 404, no redirects | 1.11 |
| Brand search "Ventra Fund" | Nothing about this company on Firecrawl or Exa. Tavily has three stale pre-pivot pages (section 1, item 2). Google's own index couldn't be checked; Search Console will show it | 2.2 |

---

## 3. Who searches, and where brokers actually look

### 3.1 Search demand on the broker side

Serpstat, US Google, December 2026. KD is Serpstat's 0–100 difficulty.

| Keyword | Searches/mo | KD | Notes |
|---|---:|---:|---|
| debanked | 5,400 | 42 | The trade publication's brand. Shows where brokers spend time |
| mca lenders | 3,600 | 21 | Mixed: merchants and brokers |
| loan broker | 1,600 | 39 | Broad, long-term only |
| merchant cash advance lenders | 880 | 24 | Mixed |
| merchant cash advance companies | 720 | 21 | Mixed; CPC $542 |
| business loan broker | 720 | 16 | |
| mca brokers | 590 | 4 | |
| mca leads | 590 | 17 | Brokers buying leads; not Ventra's to sell |
| mca broker | 480 | 5 | CPC $456 |
| mca companies | 480 | 11 | Mixed |
| non circumvention agreement | 480 | 11 | Generic legal term; /our-assurances angle |
| commercial loan broker | 480 | 9 | |
| **mca funders** | **320** | **2** | Exactly Ventra's category |
| merchant cash advance brokers | 170 | 6 | |
| merchant cash advance broker | 140 | 5 | |
| **mca iso** | **90** | **2** | |
| **mca underwriting** | **90** | **2** | /guidelines |
| **iso agreement** | **70** | **2** | /our-assurances; CPC $356 |
| how to become a business loan broker | 70 | 6 | |
| merchant cash advance funders | 50 | 26 | |
| texas hb 700 | 30 | 1 | |

57 more specific broker terms returned no data (too small): b/c/d paper funders, ISO-friendly funders, MCA ISO program, buy box, stips, clawback, backdooring, funder list, funders accepting new ISOs, and others. They are still the questions brokers type into ChatGPT and post on Reddit.

**What it means:** the whole ISO-side search market is a few thousand searches a month at almost no difficulty. A few strong pages with the right titles can take most of it. Beyond that, discovery happens off-site.

### 3.2 Where brokers find funders

| Source | What it is | Ventra today |
|---|---|---|
| [Fundara](https://fundara.co/lenders) | ~500 funders, each with its box (revenue minimums, positions, speed, restricted states and industries). Grade pages ("C paper MCA Lenders (150)"). Account holders see the ISO submissions email and phone | Not listed. **Main Capital is** |
| [Funder Intel](https://www.funderintel.com/rbf-mca-funding-companies-list) | 200+ funders. "Verified" means funding with in-house capital; checks the website and employees on LinkedIn. Claimable listings, broker intros | Not listed |
| [MCA Directory](https://mcadirectory.io/merchant-cash-advance-directory) | 79+ funders, filter by credit, positions, defaults, industry; per-industry pages; lists ISO reps | Not listed |
| [FundingTracker](https://fundingtracker.app/funders) | Facts per funder: type, max deal, schedule, "works with ISOs", states | Not listed |
| [Openbook Capital](https://www.openbookfunding.com/lenders/lists/merchant-cash-advance-funders/), [Fundnode](https://fundnode.co/funders) | Compiled from each funder's own website; "Not published" where nothing is found | Not listed |
| [Elite Funders: Best ISO programs](https://elitefunders.com/compare/best-iso-programs) | Compares programs "on what they publish": payout, products, portal, exclusivity stance, clawback policy. Most funders show "Not published" | Not listed |
| [deBanked](https://debanked.com) | The trade publication: news, a [funder people directory](https://debanked.com/funders-people/), forums with threads like "Looking for DIRECT LENDER to FUND C and D MCA paper", Broker Fair | Absent |
| r/MCAlegend, r/PrivateCreditMCA, DailyFunder | Broker communities. Recurring threads: "How do you stop the backdooring of deals?", "Can someone create a list of bad funders? Specifically ones who back door", "Best MCA funders 2026" naming backdoor offenders | Absent |

**What it means:**

- These listings are the ISO-side equivalent of the NerdWallet roundups in the November plan, and they're free or cheap to get into.
- They build entries from the funder's own public pages. Ventra's published box is more complete than most, so it should list well once it is submitted and crawlable.
- Fields Ventra gates (max advance, buy rate, points cap, clawback windows) will show as "Not published". That's the trade-off already chosen; the published fields carry the listing.
- Merchant protection is Ventra's sharpest differentiator in this market: the forums complain about backdooring constantly, and the Elite Funders table has an "exclusivity stance" column that most funders leave blank.

---

## 4. The plan

### Phase 1: Technical, in the repo (about 2 days)

Most of this exists in fundedexperts or essential-elegance and can be ported.

| # | Change | Where | Notes |
|---|---|---|---|
| 1.1 | **Done 2026-12-07.** **Stop the 307 on every internal link**: `"html_handling": "drop-trailing-slash"` under `assets` | `wrangler.jsonc` | Per Cloudflare's docs, `/folder` then serves `folder/index.html` with a 200 and `/folder/` 307s to `/folder`. One line; no build-format or link changes. Verify on a Preview: `curl -sI .../guidelines` should be 200 |
| 1.2 | **Done 2026-12-07.** Close the workers.dev duplicate: `"workers_dev": false` **and** `"preview_urls": true` | `wrangler.jsonc` | Turned off in the dashboard; both settings are now in `wrangler.jsonc`, because a deploy without `workers_dev: false` turns workers.dev back on, and an unset `preview_urls` follows `workers_dev`. Check that the next branch Preview URL still loads |
| 1.3 | **Head tags**: `description` prop; `<link rel="canonical">` and `og:url` built from `site` + the path without a trailing slash; `og:title`, `og:description`, `og:type`, `og:site_name`; `article:published_time` / `modified_time` on articles | `Layout.astro`, `PageShell.astro`, every page | Fundedexperts' title rule: append " \| Ventra Fund" only while the result fits in 60 characters; a `seoTitle` prop overrides `<title>` without changing the H1. Descriptions ≤155 characters, written per page and carrying the public numbers, as Mint Funding's do (7.2); data pages (products, industries, articles) build theirs from their data files. Titles in 4.1 |
| 1.4 | **Sitemap** at `/sitemap.xml` | `astro.config.mjs` (`@astrojs/sitemap`) | Filter out `/admin`, `/api`, `/sign`, `/partner/setup`, `/partner/portal`, `/partner/login`, `/partner/create-account`, `/search`, `/api-docs`, `/syndicate*`, `/404`. Copy fundedexperts' `singleSitemap` hook for one file at the conventional URL. `lastmod` only for articles, from their dates (1.8), never the build date |
| 1.5 | **`public/robots.txt`** | `public/` | Fundedexperts' layout: a `*` group plus a named AI-crawler group, `Disallow` for `/admin/`, `/api/`, `/sign/`, `/partner/setup`, `/partner/portal`, then `Sitemap:`. Content-Signal per decision D2. Takes effect only once the managed robots.txt is off (2.1) |
| 1.6 | **`noindex` thin pages** | `/search`, `/api-docs`, `/syndicate` while it's a stub | `Layout`'s existing `noindex` prop |
| 1.7 | **JSON-LD**, one `@id`-linked graph | new `src/lib/structured-data.ts` + a small `JsonLd` component | Model on essential-elegance's `shared/lib/schema.ts`. `Organization` on every page: name "Ventra Fund", legalName "Ventra Fund LLC", url, logo, the entity sentence (3.1), `areaServed` US, `sameAs` (Instagram now, LinkedIn when it exists). **No address, phone or email** (no-home-address rule; contacts stay behind the reveal). `WebSite` with a `SearchAction` on `/search?q=`. `BreadcrumbList` on nested pages. `FAQPage` from `faqs.ts` and each article's `faq`. `Article` on `/resources/*`. `FinancialProduct` on `/capital/*` from `funding-products.ts`. A `Service` for the ISO program on `/partners/brokers` with `audience` "ISOs and brokers". Gated figures never go in. No `Review` or `AggregateRating` |
| 1.8 | **Freshness**: `updated` field on `Article`, a visible "Updated" line under the title, `dateModified`, sitemap `lastmod` | `src/data/articles.ts`, `resources/[slug].astro` | Fundedexperts rule: the date changes only by hand, when the substance changes |
| 1.9 | **`/llms.txt`** generated from the data files | `src/pages/llms.txt.ts` | The entity sentence, the public box from `guidelines.ts`, the public program terms from `iso-program.ts`, how to onboard, links to the main pages. Few crawlers read it (one log study: OpenAI fetched robots.txt 3,990 times, llms.txt 7), but agents do and it's about an hour. Skip markdown twins for now |
| 1.10 | **Say the box in words on /guidelines**: one sentence under the H1, generated from `guidelines.ts` | `guidelines.astro` | Today the page goes straight from the H1 to the table. AI answers quote sentences: "Ventra Fund funds B and C paper MCA deals from ISOs: 500+ credit, 6+ months in business, $15k+ monthly revenue, nationwide including PR, ITIN-only owners and online banks accepted." Keeps the page scan-friendly |
| 1.11 | **Redirects for retired URLs** | `public/_redirects` | `/about/leadership`, `/careers` → `/about`; retired `/capital/*` products → `/capital`; `/who-we-fund/trucking` → `/who-we-fund`; old merchant URLs (`/apply`, `/debt-relief`) → `/why-us/iso-only` (it tells a merchant to go through a broker). Build the full list from git history. Low priority: inbound links are probably few; the gain is that a recrawl replaces stale pages with current ones |

### Phase 2: Dashboards and accounts (Nick, about half a day)

| # | Change | Notes |
|---|---|---|
| 2.1 | **Cloudflare zone settings for ventrafund.com** | Port fundedexperts' `docs/cloudflare-seo-settings.md` into this repo with the domain and route lists changed. Main items: managed robots.txt **off** (otherwise it overrides `public/robots.txt`); AI bot policies per D2; Bot Fight Mode off; **Crawler Hints on** (IndexNow to Bing, which feeds Copilot and ChatGPT search); Email Address Obfuscation off (it injects a script the site's CSP blocks); Rocket Loader off; `www` → apex 301 (a proxied `AAAA 100::` record plus a redirect rule) |
| 2.2 | **Google Search Console and Bing Webmaster Tools**: verify by DNS, submit the sitemap, request indexing of home, /guidelines, /partners/brokers, /our-assurances, /new-isos | Bing's AI Performance report shows Copilot citations. Search Console's Pages report shows which old URLs Google still holds, which settles 1.11 |
| 2.3 | **Verify after deploy** | Run fundedexperts' curl block (section 5 of its settings doc) against ventrafund.com: each crawler gets a 200, robots.txt is ours, `/sitemap.xml` and `/llms.txt` load, no 307 on internal links, and every page's canonical URL answers 200 itself, not a redirect (Mint Funding's all redirect, 7.3) |

### Phase 3: Off-site: listings, entity and community (Nick, ongoing; mostly deferred, see Status)

**3.1 One entity sentence, used word for word everywhere.** Schema description, home meta description, `llms.txt`, every directory listing, LinkedIn. Draft:

> Ventra Fund is an ISO-only direct merchant cash advance funder: it funds B and C paper deals submitted by brokers, and never markets to or contacts a broker's merchant on its own.

Always "Ventra Fund", never "Ventra" alone. Name collisions seen in search: Ventra (a Dubai impact-finance startup) and its "Ventra Capital", Ventana Fund (New Mexico), Ventra Health, Ventra Capital (Australia).

**3.2 Directory listings, in this order (deferred to a deliberately later stage).** Give each the same facts, copied from /guidelines and the entity sentence.

1. **Fundara**: where Main Capital already sits. Submit the box; the grade pages (B paper, C paper) are where Ventra belongs.
2. **Funder Intel**: claim a listing. Its verification looks at the website and at employees on LinkedIn, so do 3.3 first.
3. **MCA Directory**: submit; it lists ISO reps, so decide D4 first.
4. **FundingTracker**: submit with "works with ISOs: yes"; leave max deal blank.
5. **Elite Funders**: email the editor asking to be added to the ISO-program comparison, pointing at /our-assurances for the exclusivity and merchant-protection columns. Elite Funders is a super-broker competitor, but its page is what AI answers quote for "best MCA ISO programs".
6. **Openbook Capital and Fundnode** compile from funders' sites. Once Phase 1 ships, a short email with the /guidelines link is enough.
7. **deBanked**: ask about the funder people directory. Broker Fair and advertising cost money; park unless the budget is there.

**3.3 LinkedIn company page and named people (deferred).** Funder Intel's verification and AI engines both lean on it, it's where ISOs are, and it becomes a `sameAs` link. The footer's LinkedIn and Facebook links stay `#` until real profiles exist.

**3.4 Communities (waits on D3).** One named, disclosed Ventra person (D3) on r/MCAlegend, deBanked's forums and DailyFunder:

- Answer box questions ("anyone fund ITIN-only owners?", "C paper with three positions?") and backdooring threads honestly.
- Link /guidelines or /our-assurances only when it answers the question.
- Perplexity, Gemini and AI Overviews lean heavily on Reddit; forum threads are where "which funders don't backdoor" answers come from.

### Phase 4: Content for ISOs

**4.1 Retitle the pages that already exist.** This is the cheapest ranking work available. The H1s can stay; this is the `<title>` (via `seoTitle` where it differs) and the description.

| Page | Proposed `<title>` | Target |
|---|---|---|
| `/` | Ventra Fund: ISO-Only MCA Funder for B and C Paper | brand, mca funders |
| `/guidelines` | MCA Underwriting Guidelines for ISOs \| Ventra Fund | mca underwriting (90/2), buy box |
| `/partners/brokers` | MCA ISO Partner Program \| Ventra Fund | mca iso (90/2), iso program |
| `/our-assurances` | ISO Agreement Terms and Merchant Protection \| Ventra Fund | iso agreement (70/2), non circumvention |
| `/capital/merchant-cash-advances` | B and C Paper MCA Funding for Brokers \| Ventra Fund | mca funders (320/2), mca lenders |
| `/capital/consolidations` | MCA Consolidations for ISO Deals \| Ventra Fund | consolidation funders |
| `/why-us/transparent-pricing` | MCA Broker Commission and Points \| Ventra Fund | mca broker commission |
| `/new-isos` | New MCA ISOs: What You Need to Start \| Ventra Fund | mca broker (480/5) |
| `/who-we-fund/<industry>` | Restaurant MCA Deals We Fund \| Ventra Fund (and so on) | MCA Directory's "MCA funders for {industry}" pattern |

`/why-us/transparent-pricing` now holds the Commission page. Moving it to `/why-us/commission` with a 301 would be cleaner but is optional.

**4.2 Five new articles** (deferred to a later plan) in `/resources`, in this order. Each follows the November plan's standards (section 8): answer in the first two sentences, one table, an FAQ block, a date, figures from the data files.

| # | Article | Targets | Angle |
|---|---|---|---|
| 1 | How to become an MCA broker (ISO) | mca broker (480/5), mca brokers (590/4), how to become a business loan broker (70), loan broker (long term) | What a funder asks for (W-9, ID, voided check), how points work, how to pick funders, the questions to ask. Ends at /new-isos. A separate article on purpose: /new-isos stays "very very simple" as Nick asked |
| 2 | ISO agreement red flags | iso agreement (70/2), non circumvention agreement (480/11) | Exclusivity, non-circumvention, clawback triggers, renewal credit, who owns the merchant. Ventra's own /our-assurances is the worked example; few funders can show theirs |
| 3 | Backdooring: how funders take brokers' merchants, and how to protect yours | no measurable volume; the top complaint on r/MCAlegend | What to look for in writing, what to ask a funder. Fair and general, no named competitors |
| 4 | MCA paper grades: A, B, C and D paper | grade pages on Fundara and MCA Directory; "c paper funders" long tail | Ventra's actual box per grade from `guidelines.ts`, plus what each grade usually means elsewhere |
| 5 | State commercial financing laws: what ISOs have to do | texas hb 700 (30/1), broker registration and disclosure questions | Which states put duties on brokers (registration, disclosures). **Needs counsel's review before publishing** |

**4.3 The five existing articles** get the `updated` field, FAQ schema and a link to /guidelines where they quote the box.

**4.4 Later, if it pays:** short videos by the underwriter ("how we read bank statements", "what gets a C paper file declined"). YouTube is among the most-cited sources in AI Overviews. Not before Phases 1–3.

### Phase 5: Measure

| What | How |
|---|---|
| Where ISOs heard about Ventra | **Add an optional "How did you hear about us?" select to the /partner form**: search engine, AI assistant, a funder directory, deBanked, Reddit or a forum, LinkedIn, another broker, other. For a funnel this small it's the most reliable attribution there is. Add it once the directory listings (3.2) are live (D5) |
| Search | Search Console and Bing queries and pages, monthly |
| Crawlers | Cloudflare AI Crawl Control metrics: each crawler getting 2xx |
| AI answers | Monthly, in ChatGPT, Perplexity, Gemini, Copilot and Claude: "MCA funders that accept C paper", "ISO-friendly MCA funders that don't backdoor", "MCA funders that accept ITIN-only owners", "MCA funders that pay commission same day", "Ventra Fund reviews", "is Ventra Fund legit", "who runs Ventra Fund". Log mentioned, cited, and **any stale fact** (term loans, "$475M", "Daniel Reyes") |

---

## 5. What to keep from the November plan

| Keep | Drop or park |
|---|---|
| Section 5, technical fixes (all of it; now Phase 1–2) | MCA cost and DSCR calculators (merchant tools) |
| 7.4, brand disambiguation | Merchant consolidation and default guides |
| 8.x content standards: answer first, tables, dates, named authors, no copied text | "Business funding in {state}" pages and the merchant-facing disclosure-law hub (the broker side becomes article 5) |
| Section 9 measurement, minus the apply-draft referrer tracking (`/apply` is gone) | Owner glossary (UCC, DSCR, personal guarantee) |
| | Competitor "reviews" pages and merchant roundups (NerdWallet, Bankrate) |
| | Annual merchant data report. Revisit as an ISO-facing "what gets declined and why" once there's volume |

All of the dropped items come back on the table if D1 changes.

---

## 6. Decisions for Nick

| # | Decision | Recommendation |
|---|---|---|
| D1 | Should the site try to rank for merchant searches at all? Those are the November plan's big numbers ("merchant cash advance" 5,400/mo, "mca loan" 3,600) | **No, for now.** Merchant traffic only pays if Ventra routes those merchants to partner ISOs, which would be a new ISO perk and a product decision |
| D2 | Let AI training crawlers in (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended), or keep them blocked? Search crawlers are already allowed | **Allow**, as fundedexperts does. An unknown brand gains more from being known to the models than it loses. Google-Extended also controls Gemini app grounding |
| D3 | Who is the public face: article author, LinkedIn, the forum rep, the directory contact? | **Paused; remind Nick.** One real, named person. Directories verify through LinkedIn, AI engines cite named people over anonymous pages, and a merchant-side review site marked Mint Funding down for naming no leadership (7.4) |
| D4 | Which contact goes on directory listings? Fundara and MCA Directory show an ISO email or rep to brokers; Ventra keeps its inboxes behind the reveal on purpose | Decide with 3.2. List the onboarding form URL plus one rep. Keep the submissions inbox off listings |
| D5 | Add the "How did you hear about us?" select to /partner? | **Decided:** yes, optional, after the directory listings are done |

---

## 7. Competitor audit: Mint Funding (mintfunding.com), 2026-12-07

Mint Funding Inc. (New York) is an ISO-only direct MCA funder, the closest like-for-like competitor found so far. The site is 18 hand-written static HTML pages on Hostinger, last changed 2026-07-19. Mint made the same switch Ventra Fund did: an old merchant-era URL (`/services/`) still ranks and now 404s, and the LinkedIn page (old slug `moment-funding`, 117 followers) still has merchant copy.

### 7.1 Results

Serpstat (US Google, top 100) finds 6 keywords and about 600 visits a month, all for the brand: "mint funding" #1 (590/mo; Google's AI Overview cites the site), "mint cash advance" #1, "mint funds" #6. It finds no non-brand rankings ("mca funders", "mca iso", "direct mca funder" and so on). Ventra Fund: 0 keywords.

**Takeaway:** about five months of a well-tagged ISO site earned its own name and nothing else. On-page work makes the site correct and quotable, but alone it doesn't win "mca funders". That supports doing Phase 1 now and keeping the directories (3.2) on the list for later.

### 7.2 What they do well

| What | Mint Funding | For Ventra Fund |
|---|---|---|
| Titles lead with the category | "Mint Funding — Direct MCA Funder for ISOs \| One-Hour Decisions"; "ISO FAQ — Commissions, Buy Rates & the Box"; "Trucking MCA Files for ISOs" | Same approach as 4.1 |
| Descriptions carry numbers | Home: "one-hour decisions on clean packages, advances up to $3M, any position under 35% leverage, commissions every Monday. All 50 states." | 1.3: put the public numbers in (500+ credit, $15k+ revenue, commission the same business day when funded by 3pm ET, renewals at 40%, nationwide including PR) |
| One entity line everywhere | "The direct MCA funder for ISOs" in titles, descriptions, schema, footer and About | 3.1. Evidence it works: Tavily's company profile of Mint quotes their home description word for word |
| Complete head tags | Title, description, canonical, og:title / description / url / site_name and twitter:card on every page | 1.3 |
| JSON-LD | `FinancialService` on every page (name, alternateName, slogan, description, phone, email, areaServed); `FAQPage` on /faq (12 questions); `BreadcrumbList` on industry pages | 1.7 covers this and more (Organization, WebSite, Article, FinancialProduct) |
| The box in one sentence | FAQ "What's the box?": "Advances from $10K to $3M, buy rates from 1.30, any position under 35% total leverage, all 50 states including Texas." | Ventra's FAQ "What paper do you fund?" already does this; 1.7 puts it in `FAQPage`, 1.10 adds it to /guidelines |
| A page per broker question | /iso-partners, /how-it-works, /why-direct (a direct funder against a shopped file, side by side), /merchants ("Your merchant stays your merchant", an Always / Never list), /funded-deals, /faq | Ventra has each of these (/partners/brokers, /why-us/how-it-works, /why-us/iso-only, /our-assurances, /why-us/faq) except a funded-deals page |
| A "tape" of funded deals | /funded-deals and a ticker on the home page list fundings by amount, industry, state, position, term, buy rate and decision time, merchant names withheld. The footer calls deal examples "illustrative targets", so whether they are real is unclear | Only with real deals, and only if Nick wants deal data public. A later content item |

### 7.3 What they get wrong

| Problem | Mint Funding | Ventra Fund |
|---|---|---|
| Canonicals point at redirects | Every canonical is the `.html` URL (`/faq.html`), which 301s to `/faq`, and every internal link uses `.html` too. A canonical that redirects is a contradictory signal | The same kind of problem as Ventra's 307s. 1.1 fixes the links; build canonicals from the final URL, and 2.3 checks each one answers 200 |
| No robots.txt or sitemap | Both 404 | 1.4, 1.5 |
| www not redirected | `www.mintfunding.com` serves the site with a 200; the apex canonical limits the damage | 2.1 |
| Templated industry pages | Five pages of about 500 words sharing one description template ("Placing hvac files? ...") | Write each industry page's description by hand |
| Crawler access unclear | Hostinger answered test requests sent as GPTBot with 429, and as Googlebot and Bingbot with 403. That is probably spoof protection, since the requests didn't come from Google or Bing, so what the real crawlers get can't be seen from outside. OAI-SearchBot, ClaudeBot and PerplexityBot got 200 | 2.1, 2.3 |
| Missing pieces | No `llms.txt`, Organization or WebSite schema, `sameAs` links, or articles | 1.7, 1.9 |

Mint publishes its phone, email and starting buy rate. Ventra keeps contacts behind the reveal and gates the buy rate; that is settled, not a gap.

### 7.4 Off-site: the lesson that matters most

- **A merchant-side review site rates Mint 2.2 out of 5.** United Capital Source, a large merchant-facing broker, published "Mint Funding Review 2026: Pros, Cons & Our Verdict" (updated 2026-08-18). Its reasons:
  - merchants can't apply directly;
  - no leadership is named;
  - there are no third-party customer reviews;
  - "limited verification": only the website, a LinkedIn page and a Tracxn listing.

  It tells merchants to look elsewhere and ISOs to be careful. It ranks near the top for Mint's own name, and it's what an AI answer will quote for "is Mint Funding legit".
- **Ventra Fund fits that template on every point.** UCS has no Ventra Fund page yet (checked: 404); expect one once Ventra Fund is visible. What answers each point:
  - leadership: a named person on /about (D3);
  - verification: the LinkedIn page (3.3) and directory listings (3.2), linked from the schema's `sameAs`;
  - the merchant path: /why-us/iso-only and the FAQ "Do you work with merchants directly?" already explain it. Their first sentence should answer "can a merchant apply?" plainly, so a reviewer quotes that instead of writing "does not clearly offer".
- **Debt-settlement sites build a page per funder.** DebtMedx has "Mint Funding: what to know about your advance", a lead page for merchants who want to settle. Its `/funders/ventra-fund` URL shows only a generic page today. Nothing to do; worth knowing these show up in brand searches.
- **Another name collision.** "Is Ventra legit? Ventra data broker review" (briggsanalytics.com) is about Ventra Holdings LLC, a different company: one more reason for "Ventra Fund", never "Ventra" alone.

---

## 8. Not checked

- **Google's own index:** the SERP tool was down. Search Console (2.2) will show it.
- **Volumes:** DataForSEO was down, so section 3.1 is Serpstat only. Serpstat's difficulty scale differs from the DataForSEO scores in the November plan.
- **A claimable "ChatGPT business profile"** (planned for essential-elegance): no evidence found that one exists.

## 9. Sources

- Cloudflare: [HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/), [workers.dev routing](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), [preview URL defaults](https://developers.cloudflare.com/changelog/post/2025-10-23-preview-url-default-behavior/), [Preview noindex](https://developers.cloudflare.com/workers/previews/custom-domains/)
- Directories and comparisons linked in 3.2
- Mint Funding: [home](https://mintfunding.com/), [FAQ](https://mintfunding.com/faq), [funded deals](https://mintfunding.com/funded-deals), [merchants](https://mintfunding.com/merchants); Serpstat `domains/info` and `domains/keywords` (g_us); [United Capital Source review](https://www.unitedcapitalsource.com/business-loans/lender-reviews/mint-funding-review); [DebtMedx funder page](https://debtmedx.com/funders/mint-funding)
- Broker communities: [r/MCAlegend: stopping backdooring](https://www.reddit.com/r/MCAlegend/comments/1g4pag4/how_do_you_stop_the_backdooring_of_deals/), [r/MCAlegend: list of bad funders](https://www.reddit.com/r/MCAlegend/comments/1pr8m1l/can_someone_create_a_list_of_bad_funders/), [r/PrivateCreditMCA: best funders 2026](https://www.reddit.com/r/PrivateCreditMCA/comments/1rfeo6f/best_mca_revenuebased_funders_2026/), [deBanked forum: C and D paper](https://debanked.com/forums/business-financing/12612-looking-for-direct-lender-to-fund-c-and-d-mca-paper)
- Prior work: fundedexperts `docs/seo-checklist.md`, `docs/cloudflare-seo-settings.md`, `astro.config.mjs` (sitemap hooks), `public/robots.txt`, `src/lib/structured-data.ts`, `src/pages/llms.txt.ts`; essential-elegance `created-work/seo-notes/seo-strategy-2026-10-26.md`, `example-references/yt-transcripts/summary.md`, `shared/lib/schema.ts`, `src/pages/llms.txt.ts`
- The November plan's AI-citation research (section 7, sources in section 10) still holds
