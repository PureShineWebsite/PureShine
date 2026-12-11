import AuthPage from "@/components/AuthPage";
import { site } from "@/lib/site";

export const metadata = {
  title: "Sign In",
  description: `Sign in to your ${site.brand} account to book services and see your bookings.`,
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <AuthPage
      mode="login"
      eyebrow="Customer Account"
      title="Welcome"
      highlight="Back"
      text="Sign in to book a service. Your name, phone and address are filled in for you."
    />
  );
}
