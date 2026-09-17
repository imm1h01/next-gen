import HomeClient from "@/components/home-client";
import { SiteFooter, SiteHeader } from "@/components/site-shell";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main><HomeClient /></main>
      <SiteFooter />
    </>
  );
}
