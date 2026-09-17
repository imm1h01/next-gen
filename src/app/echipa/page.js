import TeamDirectory from "@/components/team-directory";
import { SiteFooter, SiteHeader } from "@/components/site-shell";
import { mentors } from "@/data/mentors";

export const metadata = {
  title: "Echipa",
  description: "Cunoaște mentorii NEXT GEN Science Club.",
};

export default function TeamPage() {
  return (
    <>
      <SiteHeader />
      <TeamDirectory members={mentors} />
      <SiteFooter />
    </>
  );
}
