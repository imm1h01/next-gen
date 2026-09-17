import OffersPage from "@/components/offers-page";
import { SiteFooter, SiteHeader } from "@/components/site-shell";

export const metadata = {
  title: "Oferte",
  description: "Programele FOCUS și ELITE de la NEXT GEN Science Club.",
};

export default function OffersRoute() {
  return (
    <>
      <SiteHeader />
      <OffersPage />
      <SiteFooter />
    </>
  );
}
