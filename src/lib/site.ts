/**
 * Company and contact details shown on the website, legal pages and receipts.
 * Razorpay checks these pages during website review, so keep them accurate.
 * ⚠️ Fill in every field marked TODO before going live.
 */
export const SITE = {
  name: "InEdX",
  tagline: "Where industry leaders shape tomorrow's workforce.",
  description:
    "InEdX connects colleges and universities with verified industry experts for guest lectures, workshops, faculty development programmes, curriculum reviews and mentoring.",

  /** The person or company that runs InEdX, as on your PAN / bank account. */
  operator: "Syed Luqmaan", // TODO: confirm legal name (or registered company name once registered)
  /** Registered / correspondence address. */
  address: "TODO: Full postal address, City, State, PIN",
  /** City whose courts handle disputes (usually where the operator is based). */
  jurisdictionCity: "TODO: City",

  supportEmail: "support@inedx.org",
  phone: "TODO: +91 XXXXX XXXXX",
  /** Required under India's IT Rules and DPDP Act: a named person for complaints. */
  grievanceOfficer: { name: "Syed Luqmaan", email: "grievance@inedx.org" }, // TODO: confirm

  membershipFeeInr: 299,
  refundWindowDays: 7,
  legalUpdated: "4 December 2026",
} as const;
