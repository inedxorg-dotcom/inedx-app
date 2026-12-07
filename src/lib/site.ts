/**
 * Company and contact details shown on the website, legal pages and receipts.
 * Razorpay checks these pages during website review, so keep them accurate.
 */
export const SITE = {
  name: "InEdX",
  tagline: "Where industry leaders shape tomorrow's workforce.",
  description:
    "InEdX connects universities, colleges and educational institutions with verified industry experts for guest lectures, workshops, faculty development programmes, curriculum reviews and mentoring.",

  /** The person or company that runs InEdX, as on your PAN / bank account. */
  operator: "Syed Luqmaan",
  /** Registered / correspondence address. */
  address: "Nagasandra, Bengaluru, Karnataka 560073, India",
  /** City whose courts handle disputes (usually where the operator is based). */
  jurisdictionCity: "Bengaluru",

  supportEmail: "support@inedx.org",
  phone: "+91 97391 83566",
  supportHours: "Monday to Friday, 10 am to 6 pm IST",
  /** Required under India's IT Rules and DPDP Act: a named person for complaints. */
  grievanceOfficer: { name: "Syed Luqmaan", email: "grievance@inedx.org" },

  /** How the payment shows on bank / UPI statements (Razorpay brand name). */
  statementName: "Ariar Tech",
  membershipFeeInr: 299,
  legalUpdated: "7 December 2026",

  /**
   * Founding experts shown on the home page, by profile link (inedx.org/e/<this>).
   * Add only experts who have agreed to be featured. Empty = the section is hidden.
   */
  featuredExperts: [] as string[],
};
