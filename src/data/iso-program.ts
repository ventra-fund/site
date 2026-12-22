// The ISO program's terms, in one place: the home page, the Why us pages, the FAQ and the footer all
// read them from here, so a change shows up everywhere at once.
//
// Not published (Nick, 2026-12-04): the points cap. It's kept here for when verified firms can see it;
// no public page renders it, and VerifyFirmLink / GATED (src/lib/gated.ts) stand in. The volume bonus
// and the unsigned-submission protection period were gated too, then published again on 2026-12-07.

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

export const isoProgram = {
  /** When commission is paid: by ACH, the same business day it comes due under /our-assurances 3.4
   * (Nick, 2026-12-22; it used to run every Monday and Wednesday). Reads after "Commission is paid". */
  commissionPaid: "the same day it comes due",
  /** Latest time (Eastern) on a business day that commission can come due and still be paid that day; later
   * is paid the next business day. Leaves margin before the bank's Same Day ACH deadline (Nacha's last is
   * 4:45pm ET; banks close theirs earlier). /our-assurances 3.4. */
  payoutCutoff: "2pm",
  /** Days a commission payout can go out: bank business days. The home page's commission card draws them. */
  payoutDays: ["Mon", "Tue", "Wed", "Thu", "Fri"] as Day[],
  /** Days an underwriter is on the phone, and the hours (Eastern). */
  underwriterDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as Day[],
  underwriterHours: { open: "9:30am", close: "6pm", short: "9:30–6" },
  /** Share of the balance paid in when a merchant can renew; the renewal is credited to the ISO. */
  renewAtPercent: 40,
  /** Funded volume, in dollars, that earns the volume bonus. There is no volume minimum. */
  bonusAtDollars: 100_000,
  /** The same, short, for headings and stats. */
  bonusAt: "$100k",
  /** The volume bonus: extra points, once, on the funding that takes the ISO's funded volume to
   * `bonusAtDollars` (/our-assurances 3.7). */
  bonusPoints: 1,
  /** Days a merchant stays protected to an ISO that hasn't signed the ISO agreement yet, ending early
   * if another broker submits the same merchant (/our-assurances 1.7; Nick, 2026-12-04). */
  unsignedProtectionDays: 30,
  /** Most points an ISO can add to a deal (/our-assurances 3.1). Not published. */
  maxPoints: 14,
  /** The statuses an ISO sees a deal move through. */
  dealSteps: ["Received", "Approved", "Contract sent", "Signed", "Funded"],
  /** The file itself, sent with every deal before the stips. */
  submission: [
    "Signed application",
    "Last 3 months of business bank statements, plus month-to-date",
  ],
  /** What an ISO sends us to onboard: documents about the ISO, not a merchant. Sole proprietors are
   * welcome, no LLC or corporation needed (Nick, 2026-12-03). */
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

/** The cutoff, as a sentence to follow one that says commission is paid `commissionPaid`. */
export const payoutCutoffNote = `If it comes due after ${isoProgram.payoutCutoff} Eastern, or on a weekend or bank holiday, it's paid the next business day.`;

/** "an extra point" (or "2 extra points") */
export const bonusPointsText = isoProgram.bonusPoints === 1 ? "an extra point" : `${isoProgram.bonusPoints} extra points`;

/** "an extra point on the deal that takes you to $100k funded": the volume bonus, for running copy. */
export const volumeBonus = `${bonusPointsText} on the deal that takes you to ${isoProgram.bonusAt} funded`;

/** "9:30am to 6pm, Monday to Saturday" */
export const underwriterAvailability = `${isoProgram.underwriterHours.open} to ${isoProgram.underwriterHours.close}, ${dayList(isoProgram.underwriterDays)}`;
