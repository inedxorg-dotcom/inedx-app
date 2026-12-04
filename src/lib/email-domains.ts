// Keep in sync with public.is_public_email_domain() in the database.
const PUBLIC_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in", "ymail.com",
  "outlook.com", "hotmail.com", "live.com", "msn.com", "icloud.com", "me.com",
  "rediffmail.com", "aol.com", "proton.me", "protonmail.com", "zoho.com", "zohomail.in",
  "gmx.com", "mail.com", "yandex.com",
]);

export function emailDomain(email: string): string {
  return email.trim().toLowerCase().split("@")[1] ?? "";
}

export function isPersonalEmail(email: string): boolean {
  return PUBLIC_EMAIL_DOMAINS.has(emailDomain(email));
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
