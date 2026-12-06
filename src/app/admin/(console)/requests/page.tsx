import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { ENGAGEMENT_TYPES, labelFor } from "@/lib/expert-constants";
import { REQUEST_STATUS } from "@/lib/request-constants";

export const metadata: Metadata = { title: "Requests" };

type Row = {
  id: string;
  status: string;
  engagement_type: string;
  topic: string;
  created_at: string;
  institution: { name: string } | null;
  expert: { slug: string; profile: { full_name: string | null } | null } | null;
};

export default async function AdminRequests() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("engagement_requests")
    .select("id, status, engagement_type, topic, created_at, institution:institutions(name), expert:expert_profiles(slug, profile:profiles(full_name))")
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as unknown as Row[];
  const counts = rows.reduce<Record<string, number>>((m, r) => ({ ...m, [r.status]: (m[r.status] ?? 0) + 1 }), {});

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Requests</h1>
        <p className="text-sm text-muted">Latest 100 requests from institutions to experts.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(REQUEST_STATUS).map(([k, v]) => (
          <span key={k} className="rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-line">
            {v.label}: <strong>{counts[k] ?? 0}</strong>
          </span>
        ))}
      </div>
      {error && <p className="text-sm text-danger">{error.message}</p>}
      {rows.length === 0 ? (
        <div className="rounded-card border border-line bg-white p-10 text-center text-muted shadow-card">No requests yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-white shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-xs text-muted uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Sent</th>
                <th className="px-4 py-3 font-semibold">Institution</th>
                <th className="px-4 py-3 font-semibold">Expert</th>
                <th className="px-4 py-3 font-semibold">Request</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">
                    {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}
                  </td>
                  <td className="px-4 py-3">{r.institution?.name}</td>
                  <td className="px-4 py-3">{r.expert?.profile?.full_name ?? r.expert?.slug}</td>
                  <td className="px-4 py-3">
                    <span className="block text-muted">{labelFor(ENGAGEMENT_TYPES, r.engagement_type)}</span>
                    {r.topic}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={REQUEST_STATUS[r.status]?.tone ?? "neutral"}>{REQUEST_STATUS[r.status]?.label ?? r.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
