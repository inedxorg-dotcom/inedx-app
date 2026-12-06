import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({ rpc: [] as unknown[], emailed: [] as string[] }));

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc: async (fn: string, args: unknown) => {
      calls.rpc.push([fn, args]);
      return { error: null };
    },
  }),
}));
vi.mock("@/lib/email", () => ({ sendVerifiedEmail: async (id: string) => void calls.emailed.push(id) }));

const { setVerified } = await import("@/app/admin/actions");

const form = (value: "true" | "false") => {
  const f = new FormData();
  f.set("profileId", "11111111-1111-1111-1111-111111111111");
  f.set("value", value);
  return f;
};

describe("admin blue tick", () => {
  beforeEach(() => {
    calls.rpc = [];
    calls.emailed = [];
  });

  it("emails the expert when the tick is given", async () => {
    await setVerified(form("true"));
    expect(calls.rpc).toEqual([["admin_set_verified", { p_profile: "11111111-1111-1111-1111-111111111111", p_value: true }]]);
    expect(calls.emailed).toEqual(["11111111-1111-1111-1111-111111111111"]);
  });

  it("sends nothing when the tick is removed", async () => {
    await setVerified(form("false"));
    expect(calls.rpc).toHaveLength(1);
    expect(calls.emailed).toEqual([]);
  });
});
