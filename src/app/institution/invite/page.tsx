import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { InviteScreen } from "@/components/app/invite-screen";

export const metadata: Metadata = { title: "Invite people" };

export default async function InstitutionInvitePage() {
  const profile = await requireRole("institution");
  return <InviteScreen userId={profile.id} audience="institution" />;
}
