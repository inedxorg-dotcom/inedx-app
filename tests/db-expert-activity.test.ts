/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { dir, setup } from "./db-setup";

/* Profile views, search appearances and the expert's activity feed, with their privacy rules. */

const results: [boolean, string][] = [];
const ok = (c: unknown, m: string) => results.push([Boolean(c), m]);

beforeAll(async () => {
  const db = await setup();
  await db.exec(fs.readFileSync(path.join(dir, "0006_expert_activity.sql"), "utf8")); // safe to run twice
  const as = async (role: "anon" | "authenticated" | "service_role", sub: string | null, sql: string, params: unknown[] = []): Promise<any[]> => {
    await db.exec(`set role ${role}; select set_config('test.sub', '${sub ?? ""}', false);`);
    try { return (await db.query(sql, params)).rows; } finally { await db.exec("reset role; select set_config('test.sub','',false);"); }
  };
  const err = async (role: "anon" | "authenticated" | "service_role", sub: string | null, sql: string, params?: unknown[]) => {
    try { await as(role, sub, sql, params); return null; } catch (e) { return (e as Error).message; }
  };

  const U = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
  for (const [n, e] of [[1, "dean@christuniversity.in"], [3, "expert@gmail.com"], [4, "other@gmail.com"]] as const)
    await db.query("insert into auth.users (id, email) values ($1, $2)", [U(n), e]);
  await db.exec(`
    insert into public.directory (slug, name, kind, city, domains) values ('christ-university', 'Christ University', 'university', 'Bengaluru', '{christuniversity.in}');
    update public.profiles set role = 'expert', is_verified = true, verified_at = now() where id in ('${U(3)}', '${U(4)}');
    insert into public.expert_profiles (profile_id, slug, membership_status, membership_paid_at) values
      ('${U(3)}', 'priya', 'active', now()), ('${U(4)}', 'ravi', 'active', now());
  `);
  await as("authenticated", U(1), "select public.register_institution_v2((select id from public.directory), 'Dean', null)");
  const inst = (await db.query<{ id: string }>("select id from public.institutions")).rows[0].id;

  const view = (key: string, source: string, i: string | null, user: string | null) =>
    as("service_role", null, "select public.record_profile_view('priya', $1, $2, $3, $4)", [key, source, i, user]);
  await view("visitor-hash-aaaa", "public", null, null);
  await view("visitor-hash-aaaa", "public", null, null); // same visitor, same day: counted once
  await view("visitor-hash-bbbb", "public", null, null);
  await view(inst, "institution", inst, U(1));
  await view("visitor-hash-cccc", "public", null, U(3)); // the expert looking at their own page
  ok((await db.query("select count(*)::int c from public.profile_views")).rows[0] && (await db.query<{ c: number }>("select count(*)::int c from public.profile_views")).rows[0].c === 3, "views: one per visitor per day, own views ignored");

  await as("service_role", null, "select public.record_search_appearances($1, ' Cloud Security ', $2)", [inst, [U(3), U(4)]]);
  await as("service_role", null, "select public.record_search_appearances($1, 'cloud security', $2)", [inst, [U(3)]]);
  const sa = (await db.query<{ hits: number; query: string }>("select hits, query from public.search_appearances where expert_id = $1", [U(3)])).rows;
  ok(sa.length === 1 && sa[0].hits === 2 && sa[0].query === "cloud security", "search appearances are grouped and counted");

  ok((await err("authenticated", U(1), "select public.record_profile_view('priya', 'fake-key-1234', 'public', null, null)"))?.includes("permission"), "signed-in users can't add fake views");
  ok((await err("anon", null, "select public.record_search_appearances(null, 'x', '{}')"))?.includes("permission"), "visitors can't add fake searches");
  ok((await err("authenticated", U(3), "select * from public.profile_views"))?.includes("permission"), "experts can't read raw views (who looked)");

  const a: any = (await as("authenticated", U(3), "select public.expert_activity() a"))[0].a;
  ok(a.views_7d === 3 && a.searches_7d === 2 && a.institution_views_30d === 1, "expert sees their numbers");
  const kinds = a.feed.map((f: any) => f.kind);
  ok(["institution_view", "public_views", "search", "verified", "joined"].every((k) => kinds.includes(k)), "feed has views, searches, blue tick and joining");
  const iv = a.feed.find((f: any) => f.kind === "institution_view");
  ok(iv.data.city === "Bengaluru" && iv.data.type === "university" && !JSON.stringify(iv).includes("Christ"), "institution views show city and type, never the name");
  ok(a.feed.find((f: any) => f.kind === "search").data.queries[0] === "cloud security", "feed shows what institutions searched for");
  ok(a.feed.find((f: any) => f.kind === "public_views").data.count === 2, "public views counted per day");

  const b: any = (await as("authenticated", U(4), "select public.expert_activity() a"))[0].a;
  ok(b.views_7d === 0 && b.searches_7d === 1, "each expert sees only their own activity");
  ok((await as("authenticated", U(1), "select public.expert_activity() a"))[0].a === null, "non-experts get nothing");

  void ("Cover photo (0007)");
  await db.exec("update public.expert_profiles set is_public = true, cover_url = 'https://x/cover.jpg' where slug = 'priya'");
  ok((await as("anon", null, "select public.get_public_expert('priya') e"))[0].e.cover_url === "https://x/cover.jpg", "public profile includes the cover");
  ok((await err("authenticated", U(3), "update public.expert_profiles set cover_url = null where profile_id = $1", [U(3)])) === null, "expert can change their own cover");
}, 60_000);

describe("expert activity", () => {
  it("passes every check", () => {
    const failed = results.filter(([c]) => !c).map(([, m]) => m);
    expect(failed).toEqual([]);
    expect(results.length).toBeGreaterThan(10);
  });
});
