import type { Metadata } from "next";
import { requireExpert } from "@/lib/expert";
import { displayName } from "@/lib/names";
import { ExpertAppShell } from "@/components/expert/app-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ExpertLayout({ children }: { children: React.ReactNode }) {
  const { profile, expert } = await requireExpert(true);

  return (
    <ExpertAppShell
      person={{ full_name: profile.full_name, email: profile.email, avatar_url: profile.avatar_url }}
      displayName={displayName(profile.full_name) ?? "Your account"}
      slug={expert.slug}
      isPublic={expert.is_public}
      paid={expert.membership_status === "active"}
    >
      {children}
    </ExpertAppShell>
  );
}
