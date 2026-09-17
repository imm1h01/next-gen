import AuthPage from "@/components/auth-page";
import { SiteFooter, SiteHeader } from "@/components/site-shell";

export const metadata = {
  title: "Autentificare",
  description: "Autentifică-te în contul NEXT GEN Science Club.",
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <AuthPage mode="login" />
      <SiteFooter />
    </>
  );
}
