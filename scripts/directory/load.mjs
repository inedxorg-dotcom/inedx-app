// Loads scripts/directory/seed.json into the live directory table (after migration 0005).
// Existing rows are left untouched, so admin edits are never overwritten. Safe to run again.
// Usage: node --env-file=.env.local scripts/directory/load.mjs
import fs from "node:fs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");

const rows = JSON.parse(fs.readFileSync(new URL("./seed.json", import.meta.url), "utf8"));
let done = 0;
for (let i = 0; i < rows.length; i += 500) {
  const batch = rows.slice(i, i + 500).map((r) => ({ ...r, status: "approved" }));
  const res = await fetch(`${url}/rest/v1/directory?on_conflict=slug`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=ignore-duplicates,return=minimal",
    },
    body: JSON.stringify(batch),
  });
  if (!res.ok) throw new Error(`Batch ${i}: ${res.status} ${await res.text()}`);
  done += batch.length;
  process.stdout.write(`\r${done} / ${rows.length}`);
}
console.log("\nDone.");
