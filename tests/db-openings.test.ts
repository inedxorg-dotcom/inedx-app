/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { dir, setup } from "./db-setup";

/* Openings: only admins post; every expert reads; only paid experts respond; privacy of reads and responses. */

const results: [boolean, string][] = [];
const ok = (c: unknown, m: string) => results.push([Boolean(c), m]);

beforeAll(async () => {
  const db = await setup();
  await db.exec(fs.readFileSync(path.join(dir, "0008_openings.sql"), "utf8")); // safe to run twice
  await db.exec(fs.readFileSync(path.join(dir, "0009_opening_contacts.sql"), "utf8"));
  await db.exec(fs.readFileSync(path.join(dir, "0010_opening_contact_optional.sql"), "utf8"));
  await db.exec(fs.readFileSync(path.join(dir, "0010_opening_contact_optional.sql"), "utf8")); // safe to run twice
  const as = async (role: "anon" | "authenticated", sub: string | null, sql: string, params: unknown[] = [], aal = "aal1"): Promise<any[]> => {
    await db.exec(`set role ${role}; select set_config('test.sub', '${sub ?? ""}', false); select set_config('test.aal', '${aal}', false);`);
    try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role; select set_config('test.sub','',false); select set_config('test.aal','',false);"); }
  };
  const err = async (role: "anon" | "authenticated", sub: string | null, sql: string, params?: unknown[], aal?: string) => {
    try { await as(role, sub, sql, params, aal); return null; } catch (e) { return (e as Error).message; }
  };

  const U = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
  const ADMIN = U(1), PAID = U(2), UNPAID = U(3), OTHER = U(4), PLAIN = U(5);
  for (const [id, e] of [[ADMIN, "admin@inedx.org"], [PAID, "paid@gmail.com"], [UNPAID, "unpaid@gmail.com"], [OTHER, "other@gmail.com"], [PLAIN, "someone@gmail.com"]])
    await db.query("insert into auth.users (id, email) values ($1, $2)", [id, e]);
  await db.exec(`
    update public.profiles set is_admin = true where id = '${ADMIN}';
    update public.profiles set role = 'expert' where id in ('${PAID}', '${UNPAID}', '${OTHER}');
    insert into public.expert_profiles (profile_id, slug, membership_status, membership_paid_at) values
      ('${PAID}', 'paid', 'active', now()), ('${UNPAID}', 'unpaid', 'pending_payment', null), ('${OTHER}', 'other', 'active', now());
  `);

  const post = "select public.admin_post_opening('Corporate Trainers, Bengaluru', 'Classroom training, Feb 2027. ₹12,000 per day.', 'HR@Acme.edu', '+91 98765 43210') id";
  ok((await err("authenticated", ADMIN, "select public.admin_post_opening('Trainers wanted', 'Classroom training, Feb 2027.', 'not-an-email', '+91 98765 43210')", [], "aal2"))?.includes("email"), "a contact email is required");
  ok((await err("authenticated", ADMIN, "select public.admin_post_opening('Trainers wanted', 'Classroom training, Feb 2027.', 'hr@acme.edu', '12')", [], "aal2"))?.includes("phone"), "a bad phone is refused");
  ok((await err("authenticated", ADMIN, "select public.admin_post_opening('Trainers wanted', 'Classroom training, Feb 2027.', '', null)", [], "aal2"))?.includes("email or phone"), "email or phone is needed");
  const phoneOnly = (await as("authenticated", ADMIN, "select public.admin_post_opening('Phone only one', 'Classroom training, Feb 2027.', '', '98765 43210') id", [], "aal2"))[0].id;
  const emailOnly = (await as("authenticated", ADMIN, "select public.admin_post_opening('Email only one', 'Classroom training, Feb 2027.', 'a@b.in', '  ') id", [], "aal2"))[0].id;
  const po = (await db.query<any>("select email, phone from public.opening_contacts where opening_id = $1", [phoneOnly])).rows[0];
  const eo = (await db.query<any>("select email, phone from public.opening_contacts where opening_id = $1", [emailOnly])).rows[0];
  ok(po.email === null && po.phone === "98765 43210", "phone-only contact is saved");
  ok(eo.email === "a@b.in" && eo.phone === null, "email-only contact is saved");
  await db.exec(`delete from public.openings where id in ('${phoneOnly}', '${emailOnly}')`);
  ok((await err("authenticated", ADMIN, post, [], "aal1"))?.includes("Not allowed"), "admin without the authenticator code can't post");
  ok((await err("authenticated", PAID, post, [], "aal2"))?.includes("Not allowed"), "experts can't post");
  ok((await err("authenticated", PAID, "insert into public.openings (title, body) values ('Fake opening', 'Pay me first please')"))?.includes("permission"), "experts can't write openings directly");
  const id = (await as("authenticated", ADMIN, post, [], "aal2"))[0].id;
  ok(id, "admin posts an opening");
  ok((await db.query<{ c: number }>("select count(*)::int c from public.audit_log where action = 'opening_posted' and target_id = $1", [String(id)])).rows[0].c === 1, "posting is in the audit log");

  ok((await as("authenticated", PAID, "select id from public.openings")).length === 1, "paid experts see openings");
  const c = await as("authenticated", PAID, "select email, phone from public.opening_contacts where opening_id = $1", [id]);
  ok(c.length === 1 && c[0].email === "hr@acme.edu" && c[0].phone === "+91 98765 43210", "paid experts see the contact");
  ok((await as("authenticated", UNPAID, "select * from public.opening_contacts")).length === 0, "unpaid experts don't see the contact");
  ok((await as("authenticated", PLAIN, "select * from public.opening_contacts")).length === 0, "non-experts don't see the contact");
  ok((await err("anon", null, "select * from public.opening_contacts"))?.includes("permission"), "visitors don't see the contact");
  ok((await as("authenticated", ADMIN, "select * from public.opening_contacts", [], "aal2")).length === 1, "admin sees the contact");
  ok((await err("authenticated", PAID, "update public.opening_contacts set phone = '000'"))?.includes("permission"), "experts can't change the contact");
  ok((await as("authenticated", UNPAID, "select id from public.openings")).length === 1, "unpaid experts see openings too");
  ok((await err("authenticated", PLAIN, "select id from public.openings")) === null && (await as("authenticated", PLAIN, "select id from public.openings")).length === 0, "non-experts see none");
  ok((await err("anon", null, "select id from public.openings"))?.includes("permission"), "visitors see none");

  ok((await as("authenticated", PAID, "select public.unread_openings() n"))[0].n === 1, "new opening shows a red dot");
  await as("authenticated", PAID, "select public.mark_opening_read($1)", [id]);
  await as("authenticated", PAID, "select public.mark_opening_read($1)", [id]); // twice is fine
  ok((await as("authenticated", PAID, "select public.unread_openings() n"))[0].n === 0, "opening it clears the red dot");
  ok((await as("authenticated", OTHER, "select public.unread_openings() n"))[0].n === 1, "the red dot is per expert");
  ok((await as("authenticated", OTHER, "select * from public.opening_reads")).length === 0, "experts can't see who else opened it");

  ok((await err("authenticated", UNPAID, "select public.respond_to_opening($1, 'me please')", [id]))?.includes("Activate"), "unpaid experts can't respond");
  ok((await as("authenticated", PAID, "select public.respond_to_opening($1, 'Available all of Feb') r", [id]))[0].r === true, "paid expert responds (first time)");
  ok((await as("authenticated", PAID, "select public.respond_to_opening($1, 'Available 1–20 Feb') r", [id]))[0].r === false, "responding again just updates the message");
  ok((await db.query<{ note: string }>("select note from public.opening_interests")).rows[0].note === "Available 1–20 Feb", "message is updated");
  await as("authenticated", OTHER, "select public.respond_to_opening($1, '') r", [id]);
  ok((await as("authenticated", PAID, "select * from public.opening_interests")).length === 1, "experts see only their own response");
  ok((await as("authenticated", ADMIN, "select * from public.opening_interests", [], "aal2")).length === 2, "admin sees every response");
  ok((await err("authenticated", PAID, "update public.opening_interests set note = 'x'"))?.includes("permission"), "responses change only through the app");

  await as("authenticated", OTHER, "select public.withdraw_from_opening($1)", [id]);
  ok((await as("authenticated", ADMIN, "select * from public.opening_interests", [], "aal2")).length === 1, "an expert can withdraw");

  ok((await err("authenticated", PAID, "select public.admin_set_opening_status($1, 'closed')", [id], "aal2"))?.includes("Not allowed"), "experts can't close openings");
  await as("authenticated", ADMIN, "select public.admin_set_opening_status($1, 'closed')", [id], "aal2");
  ok((await err("authenticated", OTHER, "select public.respond_to_opening($1, 'late')", [id]))?.includes("closed"), "closed openings take no responses");
  ok((await as("authenticated", OTHER, "select public.unread_openings() n"))[0].n === 0, "closed openings show no red dot");
  await as("authenticated", PAID, "select public.withdraw_from_opening($1)", [id]);
  ok((await db.query<{ c: number }>("select count(*)::int c from public.opening_interests")).rows[0].c === 1, "can't withdraw once it's closed");

  ok((await err("authenticated", ADMIN, "select * from public.opening_emails", [], "aal2"))?.includes("permission"), "the email log is server only");
}, 60_000);

describe("openings", () => {
  it("passes every check", () => {
    const failed = results.filter(([c]) => !c).map(([, m]) => m);
    expect(failed).toEqual([]);
    expect(results.length).toBeGreaterThan(20);
  });
});
