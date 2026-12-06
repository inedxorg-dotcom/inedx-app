/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

/*
 * Runs every migration on a local Postgres (with stand-ins for Supabase's auth and storage),
 * then walks through the institution network as real users would, checking each security rule.
 */

const dir = path.join(__dirname, "..", "supabase", "migrations");

async function setup() {
  const db = new PGlite({ extensions: { pg_trgm } });
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create schema storage; create schema extensions;
    grant usage on schema public, auth, extensions, storage to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.sub', true), '')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('aal', coalesce(nullif(current_setting('test.aal', true), ''), 'aal1')) $$;
    grant execute on all functions in schema auth to anon, authenticated;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, owner uuid);
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
    grant all on schema public to anon, authenticated;
  `);
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
  }
  return db;
}

const results: [boolean, string][] = [];
const ok = (c: unknown, m: string) => results.push([Boolean(c), m]);

beforeAll(async () => {
  const db = await setup();
  // Migration 0005 must be safe to run twice.
  await db.exec(fs.readFileSync(path.join(dir, "0005_institution_network.sql"), "utf8"));
  const as = async (sub: string | null, sql: string, params: unknown[] = []): Promise<any[]> => {
    await db.exec(`set role ${sub ? "authenticated" : "anon"}; select set_config('test.sub', '${sub ?? ""}', false);`);
    try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role; select set_config('test.sub','',false);"); }
  };
  const err = async (sub: string | null, sql: string, params?: unknown[]): Promise<string | null> => { try { await as(sub, sql, params); return null; } catch (e) { return (e as Error).message; } };

  const U = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
  const users: [number, string][] = [[1, "dean@christuniversity.in"], [2, "hod@christuniversity.in"], [3, "expert@gmail.com"], [4, "x@student.christuniversity.in"], [5, "tpo@newcollege.edu.in"], [6, "admin@inedx.org"]];
  for (const [n, e] of users) await db.query("insert into auth.users (id, email) values ($1, $2)", [U(n), e]);

  await db.exec(`
    insert into public.directory (slug, name, short_name, kind, city, state, domains, source) values
      ('christ-university', 'Christ University', 'Christ', 'university', 'Bengaluru', 'Karnataka', '{christuniversity.in}', 'aishe'),
      ('bms-college-of-engineering', 'B.M.S. College of Engineering', 'BMSCE', 'college', 'Bengaluru', 'Karnataka', '{}', 'inedx'),
      ('symbiosis-international-university', 'Symbiosis International University', null, 'university', 'Pune', 'Maharashtra', '{}', 'aishe'),
      ('cardiff-university', 'Cardiff University', null, 'university', 'Cardiff', null, '{cardiff.ac.uk}', 'inedx');
    update public.directory set country = 'United Kingdom' where slug = 'cardiff-university';
    -- expert 3 is a paid, public expert
    update public.profiles set role = 'expert', is_verified = true where id = '${U(3)}';
    insert into public.expert_profiles (profile_id, slug, membership_status, headline, industry, city, skills, teaching_topics, delivery_modes, engagement_types, phone)
      values ('${U(3)}', 'priya', 'active', 'Data science leader', 'Technology', 'Bengaluru', '{Python,Machine Learning}', '{AI for business}', '{online}', '{guest_lecture}', '+919999999999');
    update public.profiles set is_admin = true where id = '${U(6)}';
  `);

  void ("Directory search");
  const s = async (q: string) => (await as(null, "select name from public.search_directory($1, 5)", [q])).map((r: { name: string }) => r.name);
  ok((await s("christ"))[0] === "Christ University", "'christ' → Christ University (anyone, signed out)");
  ok((await s("bms"))[0] === "B.M.S. College of Engineering", "'bms' → B.M.S. College of Engineering");
  ok((await s("bmsce"))[0] === "B.M.S. College of Engineering", "'bmsce' short name");
  ok((await s("christ bangalore"))[0] === "Christ University", "'christ bangalore' (old city name)");
  ok((await s("symbiosys"))[0] === "Symbiosis International University", "typo 'symbiosys'");
  ok((await s("cardiff")).length === 1, "international: Cardiff");
  ok((await s("%")).length === 0, "wildcards are not special");

  void ("Sign-up and verification");
  const r1: any = (await as(U(1), "select public.register_institution_v2((select id from public.directory where slug='christ-university'), 'Dean', '+91 98')"))[0].register_institution_v2;
  ok(r1.status === "verified" && r1.auto_verified, "dean with @christuniversity.in is verified automatically");
  const r2: any = (await as(U(2), "select public.register_institution_v2((select id from public.directory where slug='christ-university'), 'HOD', null)"))[0].register_institution_v2;
  ok(!r2.new, "colleague joins the same institution");
  ok((await as(U(2), "select public.my_institution() m"))[0].m === null, "colleague can't use it until approved");
  ok((await err(U(2), "select * from public.search_experts('', null, null, null, null, false, 20, 0)"))?.includes("Only verified"), "unapproved colleague can't search experts");
  ok((await err(U(2), "select public.manage_team_member($1, true)", [U(1)])) !== null, "a member can't approve people");
  ok((await as(U(2), "select * from public.institution_team()")).length === 2, "waiting colleague sees only self + administrator");
  await as(U(1), "select public.manage_team_member($1, true)", [U(2)]);
  ok((await as(U(2), "select public.my_institution() m"))[0].m !== null, "owner approves colleague");
  ok((await as(U(1), "select * from public.institution_team()")).length === 2, "owner sees team of 2");

  const sug = (await as(U(5), "select public.suggest_directory('New Age College', 'Mysuru', 'Karnataka', 'newcollege.edu.in', 'college') id"))[0].id;
  ok((await s("new age")).length === 0, "suggested institution hidden until admin approves");
  const r5: any = (await as(U(5), "select public.register_institution_v2($1, 'TPO', null)", [sug]))[0].register_institution_v2;
  ok(r5.status === "pending", "own suggestion can be used to sign up, waits for review");
  ok((await err(U(4), "select public.register_institution_v2((select id from public.directory where slug='bms-college-of-engineering'), 'x', null)")) === null, "student domain signs up...");
  ok((await as(null, "select public.domain_matches('student.christuniversity.in', '{christuniversity.in}') m"))[0].m === false, "...but student mailboxes are never auto-verified");

  void ("Expert search and shortlists");
  const found = await as(U(1), "select full_name, slug, total from public.search_experts('machine learning', null, 'bangalore', null, null, false, 20, 0)");
  ok(found.length === 1 && found[0].slug === "priya", "search by skill + old city name finds the expert");
  ok((await as(U(1), "select count(*)::int c from public.search_experts('zzz', null, null, null, null, false, 20, 0)"))[0].c === 0, "no false matches");
  const iid = (await as(U(1), "select public.my_institution() m"))[0].m;
  await as(U(1), "insert into public.shortlists (institution_id, name) values ($1, 'FDP 2027')", [iid]);
  const sl = (await as(U(2), "select id from public.shortlists"))[0];
  ok(!!sl, "colleague sees the team's shortlist");
  await as(U(2), "insert into public.shortlist_items (shortlist_id, expert_id) values ($1, $2)", [sl.id, U(3)]);
  ok((await as(U(5), "select * from public.shortlists")).length === 0, "other institutions can't see it");
  ok((await err(U(5), "insert into public.shortlists (institution_id, name) values ($1, 'hack')", [iid])) !== null, "other institutions can't write into it");

  ok((await as(U(1), "select public.expert_id_for_slug('priya') id"))[0].id === U(3), "verified institution can open an expert by link");
  ok((await as(U(5), "select public.expert_id_for_slug('priya') id"))[0].id === null, "pending institution can't");

  void ("Requests");
  const send = `select public.send_request($1, 'guest_lecture', 'AI in Business', 'For MBA students', 'online', null, null, 'Any weekday in Jan', '90 minutes', 'MBA 2nd year', 120, null) id`;
  const rid = (await as(U(1), send, [U(3)]))[0].id;
  ok(!!rid, "dean sends a request");
  ok((await err(U(2), send, [U(3)]))?.includes("already have a request"), "no duplicate open request to the same expert");
  ok((await err(U(5), send, [U(3)]))?.includes("Only verified"), "pending institution can't send requests");
  let g: any = (await as(U(3), "select public.get_request($1) r", [rid]))[0].r;
  ok(g.requester.email === null && g.requester.phone === null, "expert can't see institution contact before accepting");
  g = (await as(U(1), "select public.get_request($1) r", [rid]))[0].r;
  ok(g.expert.email === null && g.expert.phone === null, "institution can't see expert contact before acceptance");
  ok((await as(U(5), "select public.get_request($1) r", [rid]))[0].r === null, "outsiders see nothing");
  ok((await as(U(5), "select * from public.engagement_requests")).length === 0, "outsiders can't list requests");
  ok((await err(U(3), "select public.respond_request($1, false, null, null, null)", [rid]))?.includes("reason"), "declining needs a reason");
  ok((await err(U(3), "select public.respond_request($1, false, null, 'other', '')", [rid]))?.includes("short reason"), "'Other' needs a written reason");
  ok((await err(U(1), "select public.respond_request($1, true, 'ok', null, null)", [rid])) !== null, "institution can't answer for the expert");
  await as(U(3), "select public.respond_request($1, true, 'Happy to!', null, null)", [rid]);
  g = (await as(U(2), "select public.get_request($1) r", [rid]))[0].r;
  ok(g.status === "accepted" && g.expert.email === "expert@gmail.com" && g.expert.phone, "after accepting, contacts are shared");
  ok((await as(U(3), "select public.get_request($1) r", [rid]))[0].r.requester.email === "dean@christuniversity.in", "expert sees who asked");
  ok((await as(U(3), "select * from public.list_requests('expert')")).length === 1, "expert's request list");
  ok((await as(U(2), "select * from public.list_requests('institution')")).length === 1, "team's request list");
  await as(U(1), "select public.close_request($1, 'completed')", [rid]);
  const rid2 = (await as(U(1), send, [U(3)]))[0].id;
  await as(U(3), "select public.respond_request($1, false, null, 'dates', 'Travelling that month')", [rid2]);
  ok((await as(U(1), "select status, decline_reason from public.engagement_requests where id=$1", [rid2]))[0].decline_reason === "dates", "decline with reason saved");

  void ("Admin and public");
  ok((await err(U(1), "update public.directory set is_partner = true where slug='christ-university'")) === null &&
     (await db.query<{ is_partner: boolean }>("select is_partner from public.directory where slug='christ-university'")).rows[0].is_partner === false, "non-admins can't mark partners");
  ok((await as(null, "select public.get_public_institution('christ-university') r"))[0].r.on_inedx === true, "public page knows Christ is on InEdX");
  ok((await err(null, "select * from public.engagement_requests")) !== null, "signed-out visitors can't read requests");
  ok((await err(U(1), "select public.register_institution('x','y','z','w')")) !== null, "old sign-up function is closed");

}, 60_000);

describe("institution network (database rules)", () => {
  it("every check passes", () => {
    const failed = results.filter(([c]) => !c).map(([, m]) => m);
    expect(failed).toEqual([]);
    expect(results.length).toBeGreaterThan(40);
  });
});
