// Deal guidelines as Nick gave them on 2026-12-03, shown on /guidelines and indexed by /search. The
// industry lists live in industries.ts and the stips in iso-program.ts.
import { isoProgram } from "@/data/iso-program";

/** Paper grades, one table column each. `color` is the column's tint (globals.css). */
export const tiers = [
  { name: "A paper", color: "bg-tier-a" },
  { name: "B paper", color: "bg-tier-b" },
  { name: "C paper", color: "bg-tier-c" },
];

/** Shown in a tier's cell until Nick gives the figure. */
export const TBD = "TBD";

const statementMonths = isoProgram.submission.join(" ").match(/(\d+) months of business bank statements/)?.[1];
if (!statementMonths) throw new Error("guidelines.ts: no bank statement months in the submission list in iso-program.ts");

const everyTier = (value: string) => tiers.map(() => value);

/** The guideline sheet, one row per term. Tier rows hold one value per tier; the rows after them
 * hold a single value for every tier. `gated` rows aren't published: they show only once the ISO
 * verifies its firm by email. */
export const sheet: { term: string; gated?: true; values?: string[] }[] = [
  { term: "Max advance", gated: true },
  { term: "Buy rate", gated: true },
  // The points cap isn't published either (Nick, 2026-12-04).
  { term: "Max points", gated: true },
  // Not "Term": an advance has no fixed term, only an estimate of how long remittances run.
  { term: "Estimated length", gated: true },
  // Minimums, per Nick (2026-12-03; monthly revenue raised 2026-12-07).
  { term: "Credit", values: ["620+", "550+", "500+"] },
  { term: "Time in business", values: ["1+ year", "6+ months", "6+ months"] },
  { term: "Monthly revenue", values: ["$50k+", "$25k+", "$15k+"] },
  { term: "Statements", values: everyTier(`Last ${statementMonths} months + MTD`) },
  { term: "Renewals", values: everyTier(`From ${isoProgram.renewAtPercent}% paid in`) },
  // Per Nick (2026-12-23): only Utah and the U.S. territories other than Puerto Rico are restricted.
  { term: "States", values: ["Not available for businesses with their principal place of business in, or principally directed or managed from, Utah or any U.S. territory other than Puerto Rico. Puerto Rico OK"] },
  { term: "Banks", values: ["Online-only banks OK, like Mercury, SoFi and Bluevine"] },
  { term: "Bank account", values: ["Business account in the merchant's legal name"] },
  { term: "ITIN-only owners", values: ["OK"] },
  { term: "Defaults", values: ["OK if satisfied 1+ year ago"] },
  { term: "Positions", values: ["Consolidations at 40% paid in, any number of positions. Buyouts available"] },
];

/** Bank activity we require on the statements. */
export const underwritingRequirements = [
  "4+ deposits a month",
  "6 or fewer NSFs and negative days a month",
  "$950+ average daily balance",
];
