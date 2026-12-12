import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Wand2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MemeGrid from "@/components/MemeGrid";
import TemplateCard from "@/components/TemplateCard";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";
import { track } from "@/lib/activity";
import { useSeo } from "@/lib/seo";
import { searchTemplates } from "@/lib/templates";

/** /search?q=…: matching templates first (they lead into the generator), then memes. */
const SearchPage = () => {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const templates = searchTemplates(query);

  useSeo(query ? { page: "search", path: "/search", vars: { query }, noindex: true } : { page: "searchEmpty", path: "/search", noindex: true });

  useEffect(() => {
    if (query.length >= 2) track("search", query);
  }, [query]);

  const nothing = (
    <div className="brut mx-auto max-w-md px-6 py-10 text-center">
      <div className="mb-4 text-6xl">🔍</div>
      <h2 className="mb-2 text-xl font-extrabold">{t("search.noResults", { query })}</h2>
      <p className="mb-5 text-muted-foreground">{t("search.noResultsText")}</p>
      <Button variant="pink" asChild>
        <Link to="/generator">
          <Wand2 />
          {t("nav.createMeme")}
        </Link>
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header key={query} searchQuery={query} />
      <main className="container mx-auto px-4 py-8">
        <h1 className="mb-6 text-3xl font-extrabold tracking-tight md:text-4xl">
          {query ? t("feed.resultsFor", { query }) : t("search.title")}
        </h1>

        {!query ? (
          <p className="text-muted-foreground">{t("search.prompt")}</p>
        ) : (
          <>
            {templates.length > 0 && (
              <section className="mb-10">
                <h2 className="mb-4 text-xl font-extrabold">{t("search.templates")}</h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {templates.map((template) => (
                    <TemplateCard key={template.id} template={template} />
                  ))}
                </div>
              </section>
            )}
            <section>
              {templates.length > 0 && <h2 className="mb-4 text-xl font-extrabold">{t("search.memes")}</h2>}
              <MemeGrid searchQuery={query} empty={templates.length > 0 ? <p className="text-muted-foreground">{t("feed.emptyTitle")}</p> : nothing} />
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default SearchPage;
