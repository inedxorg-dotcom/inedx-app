/** Openings: shared shape and date format for the expert pages. */
export type OpeningRow = { id: string; title: string; body: string; status: string; created_at: string };

export const postedOn = (s: string) =>
  new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export type OpeningContact = { email: string | null; phone: string | null };

/** Shown with every opening (app and email). InEdX connects; the deal is between the expert and the poster. */
export const OPENING_DISCLAIMER =
  "Please contact the person given for this requirement directly, using the email ID or phone number shown. InEdX is only a connecting platform. InEdX is not responsible for payments, dues, travel, accommodation or any other arrangement between you and the institution or organisation, before, during or after the workshop.";

/** Digits and a leading + only, for tel: and WhatsApp links. */
export const phoneDigits = (p: string) => p.replace(/[^\d+]/g, "");
