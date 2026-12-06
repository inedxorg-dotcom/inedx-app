import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getInstitution } from "@/lib/institution";
import { displayName } from "@/lib/names";
import { AppShell } from "@/components/app/app-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function InstitutionLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("institution");
  const ctx = await getInstitution();

  return (
    <AppShell
      variant="institution"
      userId={profile.id}
      person={{ full_name: profile.full_name, email: profile.email, avatar_url: profile.avatar_url }}
      displayName={displayName(profile.full_name) ?? "Your account"}
      subtitle={ctx?.institution.name ?? null}
      paid={Boolean(ctx?.active)}
    >
      {children}
    </AppShell>
  );
}
