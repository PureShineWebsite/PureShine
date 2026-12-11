import { getTranslations, setRequestLocale } from "next-intl/server";
import AuthPage from "@/components/AuthPage";
import { site } from "@/lib/site";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("signup"),
    description: t("signupDescription", { brand: site.brand }),
    robots: { index: false },
  };
}

export default async function SignupPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  return (
    <AuthPage
      mode="signup"
      eyebrow={t("eyebrow")}
      title={t("signupTitle")}
      highlight={t("signupHighlight")}
      text={t("signupText")}
    />
  );
}
