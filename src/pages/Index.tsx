import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Breadcrumbs from "@/components/Breadcrumbs";
import CategoryNav from "@/components/CategoryNav";
import MemeGrid from "@/components/MemeGrid";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import { useCategories } from "@/hooks/use-categories";
import { useI18n } from "@/i18n/I18nProvider";
import { track } from "@/lib/activity";
import { categoryPath, seoText, useSeo } from "@/lib/seo";
import NotFound from "./NotFound";

/** The home page, and the listing for one category or subcategory (/memes/:categoryId/:subcategoryId?). */
const Index = () => {
  const { t, lang, localized } = useI18n();
  const { categoryId, subcategoryId } = useParams();
  const [params] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(params.get("q") ?? "");
  const { data: categories } = useCategories();

  const category = categories?.find((c) => c.id === categoryId);
  const subcategory = category?.subcategories?.find((s) => s.id === subcategoryId);
  const missing = Boolean(categories && categoryId && (!category || (subcategoryId && !subcategory)));

  const categoryName = category && localized(category.name, category.nameAr);
  const subcategoryName = subcategory && localized(subcategory.name, subcategory.nameAr);
  const listingName = subcategoryName ? `${subcategoryName} – ${categoryName}` : categoryName;

  useEffect(() => {
    const q = params.get("q");
    if (q !== null) setSearchQuery(q);
  }, [params]);

  // Report a search once the visitor stops typing
  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) return;
    const timer = setTimeout(() => track("search", query), 1500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useSeo(
    !categoryId
      ? { page: "home", path: "/" }
      : listingName && !missing
        ? { page: "category", path: categoryPath(categoryId, subcategoryId), vars: { name: listingName } }
        : null,
  );

  if (missing) return <NotFound />;

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main>
        {!categoryId && <Hero />}

        <section id="feed" className="container mx-auto min-h-[60vh] scroll-mt-20 px-4 pb-8">
          {categoryId ? (
            <div className="mb-4 min-h-[8.5rem] pt-8">
              {category && (
                <>
                  <Breadcrumbs
                    items={
                      subcategoryName
                        ? [{ label: categoryName, to: categoryPath(categoryId) }, { label: subcategoryName }]
                        : [{ label: categoryName }]
                    }
                  />
                  <h1 className="flex items-center gap-3 text-3xl font-extrabold tracking-tight md:text-5xl">
                    {category.icon && <span aria-hidden="true">{category.icon}</span>}
                    {subcategoryName ?? categoryName}
                  </h1>
                  <p className="mt-2 max-w-2xl font-medium text-muted-foreground">
                    {searchQuery
                      ? t("feed.resultsFor", { query: searchQuery })
                      : seoText(lang, "category", { name: listingName }).description}
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="mb-4">
              <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{t("feed.trending")}</h2>
              <p className="mt-1 text-sm font-medium text-muted-foreground">
                {searchQuery ? t("feed.resultsFor", { query: searchQuery }) : t("feed.newest")}
              </p>
            </div>
          )}

          <CategoryNav selectedCategory={categoryId} selectedSubcategory={subcategoryId} />

          <MemeGrid selectedCategory={categoryId} selectedSubcategory={subcategoryId} searchQuery={searchQuery} />
        </section>

        {!categoryId && <Faq />}
      </main>

      <Footer />
    </div>
  );
};

export default Index;
