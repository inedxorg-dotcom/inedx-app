/** "SYED LUQMAAN" or "syed luqmaan" → "Syed Luqmaan". Mixed-case names are left as typed. */
export function displayName(name: string | null | undefined) {
  const n = name?.trim();
  if (!n) return null;
  if (n !== n.toUpperCase() && n !== n.toLowerCase()) return n;
  return n.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

export function firstName(name: string | null | undefined) {
  return displayName(name)?.split(/\s+/)[0] ?? null;
}

/** Greeting by the time of day in India. */
export function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}
