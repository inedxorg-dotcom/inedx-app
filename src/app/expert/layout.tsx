import type { Metadata } from "next";
import { requireExpert } from "@/lib/expert";
import { displayName } from "@/lib/names";
import { AppShell } from "@/components/app/app-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ExpertLayout({ children }: { children: React.ReactNode }) {
  const { profile, expert } = await requireExpert(true);

  return (
    <AppShell
      variant="expert"
      userId={profile.id}
      person={{ full_name: profile.full_name, email: profile.email, avatar_url: profile.avatar_url }}
      displayName={displayName(profile.full_name) ?? "Your account"}
      verified={profile.is_verified}
      slug={expert.slug}
      isPublic={expert.is_public}
      paid={expert.membership_status === "active"}
    >
      {children}
    </AppShell>
  );
}
