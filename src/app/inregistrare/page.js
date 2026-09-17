import AuthPage from "@/components/auth-page";
import { SiteFooter, SiteHeader } from "@/components/site-shell";

export const metadata = {
  title: "Înregistrare",
  description: "Creează un cont NEXT GEN Science Club.",
};

export default function RegisterPage() {
  return (
    <>
      <SiteHeader />
      <AuthPage mode="register" />
      <SiteFooter />
    </>
  );
}
