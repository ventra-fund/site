// Industry guidelines under /who-we-fund/<slug>, written for the ISO submitting the deal. `products`
// are product slugs (product-pages.ts) shown as the products to submit, in order. Only preferred
// industries get a page; /who-we-fund and /guidelines list the rest of the preferred ones and the
// restricted ones below.
export interface Industry {
  slug: string;
  name: string;
  /** Monthly revenue this industry is preferred at, when the guidelines set one (e.g. "$45k+"). */
  preferredRevenue?: string;
  /** Plural noun for the businesses, used mid-sentence in section headings ("How restaurants use…"). */
  audience: string;
  heading: string;
  /** Also the card text on the Who We Fund hub. */
  intro: string;
  /** What we look at when underwriting files from this industry. */
  underwriting: { title: string; text: string }[];
  uses: string[];
  products: string[];
  /** A deal an ISO might place, told from the ISO's side. */
  example: string;
}

export const industries: Industry[] = [
  {
    slug: "restaurants",
    name: "Restaurants",
    audience: "restaurants",
    heading: "Submitting restaurant deals",
    intro: "Restaurants, cafés, bars and food trucks, funded on the sales they're already doing.",
    underwriting: [
      { title: "Seasonal traffic", text: "Patio season and holidays bring the rush; January and February don't. Steady deposits through the dips count for more than the peak." },
      { title: "Daily card sales", text: "Card volume makes remittances easy to size, which is why advances suit restaurant files so well." },
      { title: "Urgent repairs", text: "A walk-in cooler or range going down can't wait weeks. A decision within a day means it doesn't have to." },
    ],
    uses: ["Kitchen equipment repair or replacement", "Renovations and patio build-outs", "Inventory ahead of busy seasons", "Payroll through slow months", "Opening a second location"],
    products: ["merchant-cash-advances"],
    example: "A bistro you work with loses its walk-in in July. An advance replaces it within days, and if sales drop, the merchant can ask for a reconciliation to lower the daily amount.",
  },
  {
    slug: "retail",
    name: "Retail",
    audience: "retailers",
    heading: "Submitting retail deals",
    intro: "Boutiques to hardware stores, funded on their sales history.",
    underwriting: [
      { title: "Inventory timing", text: "Retailers pay for holiday stock months before it sells. We size to the sales history, not one month's deposits." },
      { title: "Uneven months", text: "Sales spike around holidays and dip after. We read the pattern across months." },
      { title: "Supplier terms", text: "Bulk discounts reward paying upfront, a clear and common use of funds." },
    ],
    uses: ["Seasonal inventory", "Store remodels and fixtures", "Point-of-sale and e-commerce upgrades", "Marketing campaigns", "New locations"],
    products: ["merchant-cash-advances"],
    example: "A toy store you work with stocks up in September for the holidays, then remits from the November and December sales that stock produces.",
  },
  {
    slug: "construction",
    name: "Construction",
    preferredRevenue: "$45k+",
    audience: "contractors",
    heading: "Submitting construction deals",
    intro: "General contractors and trades, funded to keep crews working while invoices clear.",
    underwriting: [
      { title: "Slow receivables", text: "Net-30 to net-90 terms make deposits lumpy. We look at the pattern across jobs, not a single quiet month." },
      { title: "Upfront materials", text: "Lumber, steel and supplies are due before work starts, a clear and common use of funds." },
      { title: "Equipment costs", text: "Machinery is expensive to buy, rent or repair, and a breakdown mid-job can't wait weeks for funding." },
    ],
    uses: ["Materials for new contracts", "Payroll while waiting on invoices", "Equipment purchases and repairs", "Bonding and mobilization costs", "Taking on larger projects"],
    products: ["merchant-cash-advances"],
    example: "A roofing contractor you work with is waiting 60 days on a commercial job. An advance lets them start the next one now, and if deposits dip while they wait on the first invoice, they can ask for a reconciliation to lower the remittance.",
  },
  {
    slug: "healthcare",
    name: "Healthcare",
    audience: "healthcare practices",
    heading: "Submitting healthcare deals",
    intro: "Independent practices, clinics and wellness businesses, funded on their real cash flow.",
    underwriting: [
      { title: "Reimbursement timing", text: "Insurance claims can take weeks to pay out. We read deposits with that lag in mind." },
      { title: "Costly equipment", text: "Imaging, chairs and diagnostic tools are major purchases, and a broken one stops appointments until it's replaced." },
      { title: "Growth costs", text: "Adding a provider or a location needs capital before the revenue it brings." },
    ],
    uses: ["Medical and dental equipment", "Practice expansion and build-outs", "Hiring providers and staff", "Covering reimbursement gaps", "Technology and software upgrades"],
    products: ["merchant-cash-advances"],
    example: "A dental practice you work with is adding a second operatory. An advance covers the equipment within days, and remittances come from the patient revenue the new room brings in.",
  },
];

/** Preferred industries without a page of their own (every industry above is preferred too). */
export const morePreferred = ["HVAC", "Electric", "Plumbing", "Consulting", "Franchise businesses"];

/** Restricted industries: we don't fund them, so they're listed for ISOs not to submit. Also keep
 * them out of example copy elsewhere on the site. */
export const restricted = [
  "Trucking / Logistics", "Financial firms", "Insurance", "Brokerage firms",
  "Attorneys", "Cannabis", "Auto sales", "Oil & Gas",
];

/** Other files we can't fund, shown under the restricted industries. */
export const notFunded = ["Startups under six months old", "Personal or consumer use", "Non-profits"];
