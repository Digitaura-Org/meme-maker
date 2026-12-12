import { Link, useParams } from "react-router-dom";
import { Wand2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import TemplateCard from "@/components/TemplateCard";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";
import { templatePath, useSeo } from "@/lib/seo";
import { findTemplate, memeTemplates, templateName } from "@/lib/templates";
import NotFound from "./NotFound";

/** /template/:id: one template, with a button that opens it in the generator. */
const TemplatePage = () => {
  const { id } = useParams();
  const { t, lang, formatNumber } = useI18n();
  const template = findTemplate(id);
  const name = template ? templateName(template, lang) : "";
  useSeo(template ? { page: "template", path: templatePath(template.id), vars: { name } } : null);

  if (!template) return <NotFound />;
  const others = memeTemplates.filter((tpl) => tpl.id !== template.id);

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Breadcrumbs items={[{ label: t("footer.generator"), to: "/generator" }, { label: name }]} />
        <article className="grid items-start gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div className="brut overflow-hidden bg-secondary">
            <img src={template.image} alt={name} className="mx-auto block max-h-[70vh] w-full object-contain" />
          </div>
          <div>
            <span className="mb-3 inline-flex rounded-full border-2 border-ink bg-sky px-3 py-1 text-sm font-bold shadow-brut-sm">
              {t("template.badge")}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{name}</h1>
            <p className="mt-3 text-muted-foreground">{t("template.intro", { name })}</p>
            <p className="mt-2 text-sm font-semibold">{t("template.captions", { count: formatNumber(template.captions.length) })}</p>
            <Button variant="gold" size="xl" className="mt-6" asChild>
              <Link to={`/generator?template=${template.id}`}>
                <Wand2 />
                {t("template.make")}
              </Link>
            </Button>
          </div>
        </article>

        <section className="mt-14">
          <h2 className="mb-5 text-2xl font-extrabold tracking-tight md:text-3xl">{t("template.more")}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {others.map((tpl) => (
              <TemplateCard key={tpl.id} template={tpl} />
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default TemplatePage;
