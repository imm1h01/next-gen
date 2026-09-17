import AuthPage from "@/components/auth-page";
import { SiteFooter, SiteHeader } from "@/components/site-shell";

export const metadata = {
  title: "Parolă uitată",
  description: "Resetează parola contului NEXT GEN Science Club.",
};

export default function ForgotPasswordPage() {
  return (
    <>
      <SiteHeader />
      <AuthPage mode="forgot" />
      <SiteFooter />
    </>
  );
}
