import type { Metadata } from "next";
import { requireExpert } from "@/lib/expert";
import { InviteScreen } from "@/components/app/invite-screen";

export const metadata: Metadata = { title: "Invite people" };

export default async function ExpertInvitePage() {
  const { profile } = await requireExpert();
  return <InviteScreen userId={profile.id} audience="expert" />;
}
