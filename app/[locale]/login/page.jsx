import { getTranslations, setRequestLocale } from "next-intl/server";
import AuthPage from "@/components/AuthPage";
import { site } from "@/lib/site";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("login"),
    description: t("loginDescription", { brand: site.brand }),
    robots: { index: false },
  };
}

export default async function LoginPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  return (
    <AuthPage
      mode="login"
      eyebrow={t("eyebrow")}
      title={t("loginTitle")}
      highlight={t("loginHighlight")}
      text={t("loginText")}
    />
  );
}
