import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ReportForm } from "@/components/ReportForm";
import { Button } from "@/components/ui/button";
import { CONTACT_EMAIL, LEGAL_UPDATED, legalCopy, type LegalKey } from "@/content/legal";
import { useI18n } from "@/i18n/I18nProvider";
import { getTrackingChoice, getVisitorId, setTrackingChoice } from "@/lib/activity";
import { seoText, useSeo } from "@/lib/seo";

/** The "visit log on/off" switch and the visitor's ID, on the privacy page. */
const TrackingChoice = () => {
  const { t } = useI18n();
  const [off, setOff] = useState(getTrackingChoice() === "off");
  const toggle = () => {
    setTrackingChoice(off ? "on" : "off");
    setOff(!off);
  };
  return (
    <div className="brut my-6 space-y-3 p-5">
      <Button variant={off ? "gold" : "outline"} onClick={toggle}>
        {off ? t("consent.ok") : t("consent.decline")}
      </Button>
      <p className="text-sm text-muted-foreground">
        ID: <code dir="ltr" className="select-all rounded bg-secondary px-1.5 py-0.5">{getVisitorId()}</code>
      </p>
    </div>
  );
};

const LegalPage = ({ page }: { page: LegalKey }) => {
  const { t, lang } = useI18n();
  useSeo({ page, path: `/${page}` });
  const heading = seoText(lang, page).title.split(" | ")[0];
  const sections = legalCopy[lang][page];
  const date = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : lang, { dateStyle: "long" }).format(new Date(LEGAL_UPDATED));

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header />
      <main className="container mx-auto max-w-3xl px-4 py-10 md:py-14">
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{heading}</h1>
        {page !== "contact" && <p className="mt-2 text-sm text-muted-foreground">{t("legal.updated", { date })}</p>}

        <div className="mt-8 space-y-7">
          {sections.map((section, i) => (
            <section key={i}>
              {section.heading && <h2 className="mb-2 text-xl font-extrabold">{section.heading}</h2>}
              {section.paragraphs.map((text) => (
                <p key={text} className="mb-3 leading-relaxed text-foreground/85">{text}</p>
              ))}
            </section>
          ))}
        </div>

        {page === "privacy" && <TrackingChoice />}

        {(page === "contact" || page === "dmca") && CONTACT_EMAIL && (
          <Button variant="gold" size="lg" className="mt-4" asChild>
            <a href={`mailto:${CONTACT_EMAIL}`}>
              <Mail />
              {t("legal.emailUs")}: <span dir="ltr">{CONTACT_EMAIL}</span>
            </a>
          </Button>
        )}

        {page === "contact" && (
          <p className="mt-6 text-sm">
            <Link to="/dmca" className="font-semibold underline">{t("footer.dmca")}</Link>
          </p>
        )}

        {(page === "dmca" || (page === "contact" && !CONTACT_EMAIL)) && (
          <section className="brut mt-8 p-6">
            <h2 className="mb-4 text-xl font-extrabold">{t("legal.reportForm")}</h2>
            <ReportForm withUrl={page === "dmca"} defaultReason={page === "dmca" ? "copyright" : "other"} />
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default LegalPage;
