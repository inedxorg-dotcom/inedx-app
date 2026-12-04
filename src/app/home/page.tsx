import { redirect } from "next/navigation";
import { getSession, homePathFor } from "@/lib/auth";

/** "Go to your account" → the right place for this user. */
export default async function HomeRedirect() {
  const { profile } = await getSession();
  redirect(homePathFor(profile));
}
