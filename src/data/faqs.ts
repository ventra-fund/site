// FAQ content, grouped by topic, written for ISOs ("your merchant", never the merchant as "you").
// The FAQ page shows every group; each product page shows its own group (keyed by the product's slug
// in product-pages.ts). Program terms come from iso-program.ts.
import { isoProgram, volumeBonus } from "@/data/iso-program";
import { GATED } from "@/lib/gated";
import { minimumRequirements } from "@/data/funding-products";

export interface Faq {
  q: string;
  /** Answer paragraphs. */
  a: string[];
  list?: string[];
  pros?: string[];
  cons?: string[];
}

export interface FaqGroup {
  id: string;
  title: string;
  items: Faq[];
}

export const faqGroups: FaqGroup[] = [
  {
    id: "onboarding",
    title: "Onboarding",
    items: [
      {
        q: "Who can partner with Ventra Fund?",
        a: ["ISOs and commercial finance brokers. Syndicators and service providers can reach us through our contact form."],
      },
      {
        q: "What do I need to onboard?",
        a: ["You'll need a corporation or LLC: our ISO agreement is with firms, not sole proprietors. You can send deals before any paperwork: when your first deal is approved, you finish onboarding by signing our ISO agreement and sending these documents, all about you rather than your merchant:"],
        list: isoProgram.onboardingDocs.map((d) => d.name),
      },
      {
        q: "I'm new to the business. Can I still onboard?",
        a: [`Yes. If you'd like, start with a free strategy plan. You can also have ${isoProgram.techManager.calls} free calls with a technical manager, for training on our CRM or a walkthrough of how to integrate it into your own system, then ${isoProgram.techManager.devDays} days of free help building that integration.`],
      },
      {
        q: "Do you work with merchants directly?",
        a: ["No. We fund only through ISOs and we have no sales floor. A business owner who finds us is asked to go through their broker."],
      },
      {
        q: "Is there a volume minimum?",
        a: [`No. Send one deal a month or fifty. You earn ${volumeBonus}.`],
      },
      {
        q: "How do I submit deals?",
        a: [`Send files to your relationship manager or to our submissions inbox, which is on our ISO Contractual Obligations page. You don't have to finish onboarding first, but until you sign our ISO agreement, a merchant you send is yours for ${isoProgram.unsignedProtectionDays} days, or until another broker submits it. Your relationship manager handles submissions, status updates and commission questions.`],
      },
    ],
  },
  {
    id: "submitting",
    title: "Submitting deals",
    items: [
      {
        q: "What do I need to submit a deal?",
        a: ["The application and statements, then the stips:"],
        list: [...isoProgram.submission, ...isoProgram.stips],
      },
      {
        q: "What paper do you fund?",
        a: [`Mainly B and C paper, and we take A paper too. Minimums start at a ${minimumRequirements.creditScore} credit score, ${minimumRequirements.monthlyRevenue} in monthly revenue and ${minimumRequirements.timeInBusiness} in business, and vary by paper grade and product; see the deal guidelines for the full picture.`],
      },
      {
        q: "Do you fund merchants with open positions?",
        a: ["Yes, files with existing advances are considered. We look at the whole position stack before we fund, and when the stack is the problem, a consolidation can be the better submission."],
      },
      {
        q: "How fast is a decision?",
        a: ["Automated checks on industry type and position stack give you a quick pre-approval. A person then underwrites the file, and most files get a decision within a day."],
      },
      {
        q: "Does submitting a deal pull the merchant's credit?",
        a: ["No. There's no credit check when you submit. We run a soft inquiry only when the merchant signs an approved contract, and it doesn't affect their score. We never run a hard pull."],
      },
      {
        q: "What happens if you decline a file?",
        a: ["You get the reason with the decision. If we got something wrong, tell us and we'll take another look."],
      },
    ],
  },
  {
    id: "your-merchants",
    title: "Your merchants",
    items: [
      {
        q: "Will you contact my merchant?",
        a: ["Only for the verification call, and we make it in your name. Beyond that, we never contact your merchant on our own or market to them around you."],
      },
      {
        q: "What happens to a merchant you decline?",
        a: [`They stay yours while our agreement is in effect. A decline doesn't free a merchant up for us: we never market to them or contact them on our own, and when their numbers improve, you're the one who brings them back. The one exception: if another broker submits the merchant more than ${isoProgram.laterBrokerDays} days after you and we fund it through them, that funding is theirs.`],
      },
      {
        q: "Do you send my file to other funders?",
        a: ["No. We don't shop your file, and it stays with our team."],
      },
      {
        q: "What can the merchant use the funds for?",
        a: ["Any legitimate business purpose, such as:"],
        list: ["Payroll and operating costs", "Inventory and supplies", "Equipment purchases and repairs", "Marketing and expansion", "Bridging slow-paying customers or seasonal dips"],
      },
    ],
  },
  {
    id: "commission",
    title: "Commission and renewals",
    items: [
      {
        q: "When do I get paid?",
        a: [`If the merchant receives its funds by ${isoProgram.payoutCutoff} Eastern on a business day, we pay your commission by ACH that same day. Otherwise, we pay it the next business day.`],
      },
      {
        q: "How do points work?",
        a: [`You set your points on every deal, up to one point below our cap, and the volume bonus can add that last point. Our cap: ${GATED}. Each point earns you 1% of the Purchase Price. Your commission is built into the merchant's total cost, and the merchant sees that cost in dollars before signing.`],
      },
      {
        q: "Do I get paid on renewals?",
        a: [`Yes. Merchants can renew at ${isoProgram.renewAtPercent}% paid in, and every renewal is credited to you at the same commission as the first funding.`],
      },
    ],
  },
  {
    id: "merchant-cash-advances",
    title: "Merchant Cash Advances",
    items: [
      {
        q: "How does a merchant cash advance work?",
        a: ["Your merchant gets a lump sum now by selling a share of its future receipts. We debit a set daily or weekly amount based on that share, and the merchant can ask for a reconciliation at any time to lower it if sales drop."],
      },
      {
        q: "What are the pros and cons for the merchant?",
        a: ["An advance trades a higher cost for speed and flexibility."],
        pros: ["Reconciliation on request if sales drop", "Fast decisions, often within a day", "Credit history matters less than revenue"],
        cons: ["A higher total cost, in exchange for speed", "Remittances are frequent, typically daily or weekly", "Built for short-term needs"],
      },
    ],
  },
  {
    id: "consolidations",
    title: "Consolidations",
    items: [
      {
        q: "What does a consolidation do?",
        a: ["It replaces several open advances with one new advance. We pay off the balances and the merchant makes one remittance, often at a lower combined cost."],
      },
      {
        q: "What are the pros and cons for the merchant?",
        a: ["Consolidation simplifies, but compare the totals carefully."],
        pros: ["One remittance instead of several","Often a lower blended cost", "Can free up daily cash flow"],
        cons: ["Can cost more in total than the positions it replaces","Requires at least a year in business", "Not every existing position can be paid off"],
      },
    ],
  },
];

export const faqGroup = (id: string) => faqGroups.find((g) => g.id === id);
