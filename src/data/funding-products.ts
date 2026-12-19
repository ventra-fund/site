// No max advance or estimated length here: like the buy rates on /guidelines, they aren't
// published, and the pages show VerifyFirmLink in their place.
export interface FundingProduct {
  title: string;
  category: string;
  description: string;
  bestFor: string;
  timeToFund: string;
  repayment: string;
  requirements: {
    creditScore: string;
    monthlyRevenue: string;
    timeInBusiness: string;
  };
}

export const fundingProducts: FundingProduct[] = [
  {
    title: "Merchant Cash Advances",
    category: "Working Capital",
    description: "Your merchant gets a lump sum now by selling a share of its future receipts. We debit a set daily or weekly amount based on that share, and the merchant can ask for a reconciliation at any time to lower it if sales drop.",
    bestFor: "Seasonal and high card-volume merchants",
    timeToFund: "As fast as 24 hrs",
    repayment: "Set daily or weekly amount, adjustable by reconciliation",
    requirements: {
      // The C paper minimums on /guidelines (guidelines.ts).
      creditScore: "500",
      monthlyRevenue: "$15k+",
      timeInBusiness: "6+ months",
    },
  },
  {
    title: "Consolidations",
    category: "Stacked Positions",
    description: "One new advance that pays off your merchant's open positions. They make one remittance, usually at a lower combined cost.",
    bestFor: "Merchants carrying two or more open positions",
    timeToFund: "2 – 4 days",
    repayment: "One remittance",
    requirements: {
      creditScore: "500",
      monthlyRevenue: "$15k+",
      timeInBusiness: "1+ year",
    },
  },
];

/** URL segment for a product's page under /capital, e.g. "Merchant Cash Advances" → "merchant-cash-advances". */
export const productSlug = (p: Pick<FundingProduct, "title">) =>
  p.title.toLowerCase().replace(/\([^)]*\)/g, "").trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// The loosest requirement across all products, for the "Minimum requirements" summary on the
// capital page. Derived here so the summary can't drift from the per-product figures above.
const firstNumber = (s: string) => Number(s.match(/[\d.]+/)?.[0] ?? Infinity);
const months = (s: string) => (/year/i.test(s) ? 12 : 1) * firstNumber(s);
const minBy = <T,>(items: T[], score: (item: T) => number) =>
  items.reduce((best, item) => (score(item) < score(best) ? item : best));

export const minimumRequirements = {
  creditScore: minBy(fundingProducts, (p) => firstNumber(p.requirements.creditScore)).requirements.creditScore,
  monthlyRevenue: minBy(fundingProducts, (p) => firstNumber(p.requirements.monthlyRevenue)).requirements.monthlyRevenue,
  timeInBusiness: minBy(fundingProducts, (p) => months(p.requirements.timeInBusiness)).requirements.timeInBusiness,
};
