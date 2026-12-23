// The ISO program's terms, in one place: the home page, the Why us pages, the FAQ and the footer all
// read them from here, so a change shows up everywhere at once.
//
// Not published (Nick, 2026-12-04): the points cap. It's kept here for when verified firms can see it;
// no public page renders it, and VerifyFirmLink / GATED (src/lib/gated.ts) stand in. The volume bonus
// and the unsigned-submission protection period were gated too, then published again on 2026-12-07.
//
// Since 2026-12-23 these follow the temporary ISO agreement (/our-assurances 1.3), which runs until
// March 31, 2027 or until an ISO signs the new version.

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type Day = (typeof DAYS)[number];

const DAY_NAMES: Record<Day, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
  Sat: "Saturday",
  Sun: "Sunday",
};

/** One onboarding document. `outline` picks its drawing on /new-isos (DocOutline.astro), and `shows`
 * names the parts the drawing highlights. */
export interface OnboardingDoc {
  name: string;
  outline: "w9" | "license" | "check";
  shows: string;
}

/** Business days to pay commission after funding; see `payoutBusinessDays` below. */
const PAYOUT_BUSINESS_DAYS = 2;

export const isoProgram = {
  /** Business days after the merchant receives its funds within which commission is paid by ACH
   * (/our-assurances 3.4, temporary ISO agreement, 2026-12-22). It replaced same-day payouts with a 2pm
   * Eastern cutoff, which replaced Monday and Wednesday payouts. */
  payoutBusinessDays: PAYOUT_BUSINESS_DAYS,
  /** When commission is paid. Reads after "Commission is paid". */
  commissionPaid: `within ${PAYOUT_BUSINESS_DAYS} business days of funding`,
  /** Days a commission payout can go out: bank business days. The home page's commission card draws them. */
  payoutDays: ["Mon", "Tue", "Wed", "Thu", "Fri"] as Day[],
  /** Days an underwriter is on the phone, and the hours (Eastern). */
  underwriterDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as Day[],
  underwriterHours: { open: "9:30am", close: "6pm", short: "9:30–6" },
  /** Share of the balance paid in when a merchant can renew; the renewal is credited to the ISO. */
  renewAtPercent: 40,
  /** The volume bonus step, in dollars: each time the ISO's funded volume crosses another multiple of it,
   * the funding that crosses it earns the bonus (/our-assurances 3.7). There is no volume minimum. */
  bonusAtDollars: 100_000,
  /** The same, short, for headings and stats. */
  bonusAt: "$100k",
  /** The volume bonus: extra points on each funding that crosses another `bonusAtDollars`. */
  bonusPoints: 1,
  /** Days a merchant stays protected to an ISO that hasn't signed the ISO agreement yet, ending early
   * if another broker submits the same merchant (/our-assurances 1.7; Nick, 2026-12-04). */
  unsignedProtectionDays: 30,
  /** After an ISO signs: once this many days have passed since its submission, another broker who submits
   * a merchant the ISO hasn't funded yet gets that funding if we fund it through them (/our-assurances 1.5). */
  laterBrokerDays: 30,
  /** The most points any one funding pays, volume bonus included (/our-assurances 3.1 and 3.7). Not
   * published: GATED stands in for it. */
  pointsCap: 13,
  /** The most points an ISO chooses on a deal: one below the cap, so the volume bonus fits under it. Not
   * published; the site words it as "one point below our cap". */
  maxPoints: 12,
  /** The statuses an ISO sees a deal move through. */
  dealSteps: ["Received", "Approved", "Contract sent", "Signed", "Funded"],
  /** The file itself, sent with every deal before the stips. */
  submission: [
    "Signed application",
    "Last 3 months of business bank statements, plus month-to-date",
  ],
  /** What an ISO sends us to onboard: documents about the ISO, not a merchant. The ISO must be a
   * corporation or LLC (temporary ISO agreement, 2026-12-22); sole proprietors were welcome before. */
  onboardingDocs: [
    { name: "W-9", outline: "w9", shows: "Name and tax ID" },
    { name: "Driver's license or passport", outline: "license", shows: "Name and photo" },
    { name: "Voided check", outline: "check", shows: "Routing and account numbers" },
  ] satisfies OnboardingDoc[],
  /** Optional free help for a new ISO, after an optional free strategy plan to start: calls with a technical
   * manager, for training on our CRM or to walk through integrating it into the ISO's own system, then days
   * of hands-on development help with that integration (Nick, 2026-12-03). */
  techManager: { calls: 2, devDays: 2 },
  /** Stips, as given in the deal guidelines (2026-12-03). */
  stips: [
    "Driver's license",
    "Voided check",
    "CC statement / AR, on request",
    "Funding call / bank login",
    "Proof of ownership, on request",
  ],
};

/** "Monday and Wednesday", "Monday to Saturday": a run of consecutive days reads as a range. */
export function dayList(days: Day[]): string {
  const names = days.map((d) => DAY_NAMES[d]);
  const indexes = days.map((d) => DAYS.indexOf(d));
  const consecutive = indexes.every((n, i) => i === 0 || n === indexes[i - 1] + 1);
  if (days.length > 2 && consecutive) return `${names[0]} to ${names[names.length - 1]}`;
  if (names.length <= 2) return names.join(" and ");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** "Mon & Wed": the short form for stat headings. */
export const shortDays = (days: Day[]) =>
  days.length > 2 ? `${days[0]}–${days[days.length - 1]}` : days.join(" & ");

/** "Paid within 2 business days": the payout, as a card title. */
export const payoutTitle = `Paid within ${isoProgram.payoutBusinessDays} business days`;

/** "an extra point" (or "2 extra points") */
export const bonusPointsText = isoProgram.bonusPoints === 1 ? "an extra point" : `${isoProgram.bonusPoints} extra points`;

/** "an extra point on every deal that takes your funded total across another $100k": the volume bonus,
 * for running copy. */
export const volumeBonus = `${bonusPointsText} on every deal that takes your funded total across another ${isoProgram.bonusAt}`;

/** "9:30am to 6pm, Monday to Saturday" */
export const underwriterAvailability = `${isoProgram.underwriterHours.open} to ${isoProgram.underwriterHours.close}, ${dayList(isoProgram.underwriterDays)}`;
