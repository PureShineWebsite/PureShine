import AuthPage from "@/components/AuthPage";
import { site } from "@/lib/site";

export const metadata = {
  title: "Create Account",
  description: `Create a free ${site.brand} account to book cleaning and maintenance services.`,
  robots: { index: false },
};

export default function SignupPage() {
  return (
    <AuthPage
      mode="signup"
      eyebrow="Customer Account"
      title="Create Your"
      highlight="Account"
      text="One free account to book services, save your address and track your bookings."
    />
  );
}
