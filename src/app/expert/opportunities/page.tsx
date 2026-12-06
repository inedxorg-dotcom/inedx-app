import { redirect } from "next/navigation";

/** Old link: Opportunities is now Requests. */
export default function OpportunitiesPage() {
  redirect("/expert/requests");
}
