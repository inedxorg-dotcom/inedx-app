import type { Metadata } from "next";
import { requireExpert } from "@/lib/expert";
import { displayName } from "@/lib/names";
import { AppShell } from "@/components/app/app-shell";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ExpertLayout({ children }: { children: React.ReactNode }) {
  const { profile, expert } = await requireExpert(true);
  const paid = expert.membership_status === "active";

  // New requests waiting for a reply, and openings not opened yet: counts on their tabs.
  let waiting = 0;
  let unread = 0;
  if (paid) {
    const supabase = await createClient();
    const [{ count }, { data: openings }] = await Promise.all([
      supabase
        .from("engagement_requests")
        .select("id", { count: "exact", head: true })
        .eq("expert_id", profile.id)
        .eq("status", "sent"),
      supabase.rpc("unread_openings"),
    ]);
    waiting = count ?? 0;
    unread = typeof openings === "number" ? openings : 0;
  }

  return (
    <AppShell
      variant="expert"
      userId={profile.id}
      person={{ full_name: profile.full_name, email: profile.email, avatar_url: profile.avatar_url }}
      displayName={displayName(profile.full_name) ?? "Your account"}
      verified={profile.is_verified}
      slug={expert.slug}
      isPublic={expert.is_public}
      paid={paid}
      badges={{ "/expert/requests": waiting, "/expert/openings": unread }}
    >
      {children}
    </AppShell>
  );
}
