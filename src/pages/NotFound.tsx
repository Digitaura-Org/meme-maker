import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";
import { useSeo } from "@/lib/seo";

const NotFound = () => {
  const location = useLocation();
  const { t } = useI18n();
  useSeo({ page: "notFound" });

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header />
      <main className="container mx-auto flex min-h-[60vh] items-center justify-center px-4 py-16">
        <div className="brut max-w-lg -rotate-1 p-10 text-center">
          <p className="font-display text-8xl font-extrabold leading-none tracking-tighter">
            4<span className="inline-block animate-wiggle">🤡</span>4
          </p>
          <h1 className="mt-6 text-2xl font-extrabold">{t("notFound.title")}</h1>
          <p className="mb-8 mt-2 text-muted-foreground">{t("notFound.text")}</p>
          <Button variant="gold" size="lg" asChild>
            <Link to="/">{t("notFound.home")}</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
