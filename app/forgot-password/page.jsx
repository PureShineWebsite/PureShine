import AuthPage from "@/components/AuthPage";
import { site } from "@/lib/site";

export const metadata = {
  title: "Forgot Password",
  description: `Reset the password of your ${site.brand} account.`,
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      mode="forgot"
      eyebrow="Customer Account"
      title="Reset Your"
      highlight="Password"
      text="We will email you a code to set a new password."
    />
  );
}
