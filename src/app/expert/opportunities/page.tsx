import { redirect } from "next/navigation";

/** Old link: Opportunities is now Openings. */
export default function OpportunitiesPage() {
  redirect("/expert/openings");
}
