import { Navigate, useParams, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Breadcrumbs from "@/components/Breadcrumbs";
import CategoryNav from "@/components/CategoryNav";
import MemeGrid, { type MemeSort } from "@/components/MemeGrid";
import StickerPromo from "@/components/StickerPromo";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import { useCategories } from "@/hooks/use-categories";
import { useI18n } from "@/i18n/I18nProvider";
import type { TranslationKey } from "@/i18n/translations";
import { inLanguage } from "@/lib/audience";
import { categoryPath, seoText, useSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";
import NotFound from "./NotFound";

const SORTS: { value: MemeSort; label: TranslationKey }[] = [
  { value: "trending", label: "feed.tabTrending" },
  { value: "new", label: "feed.tabNew" },
  { value: "top", label: "feed.tabTop" },
];

/** Trending / New / All-time tabs, kept in the URL (?sort=) so a view can be shared. */
const SortTabs = ({ sort, defaultSort }: { sort: MemeSort; defaultSort: MemeSort }) => {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const choose = (value: MemeSort) => {
    const next = new URLSearchParams(params);
    if (value === defaultSort) next.delete("sort");
    else next.set("sort", value);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  return (
    <div role="tablist" aria-label={t("feed.sortLabel")} className="mb-5 flex flex-wrap gap-2">
      {SORTS.map(({ value, label }) => (
        <button
          key={value}
          role="tab"
          aria-selected={sort === value}
          onClick={() => choose(value)}
          className={cn(
            "rounded-full border-2 px-3.5 py-1.5 text-sm font-bold transition-colors",
            sort === value ? "border-ink bg-ink text-background" : "border-ink/20 bg-card hover:border-ink",
          )}
        >
          {t(label)}
        </button>
      ))}
    </div>
  );
};

/** The home page, and the listing for one category or subcategory (/memes/:categoryId/:subcategoryId?). */
const Index = () => {
  const { t, lang, localized } = useI18n();
  const { categoryId, subcategoryId } = useParams();
  const [params] = useSearchParams();
  const { data: categories } = useCategories();

  const defaultSort: MemeSort = categoryId ? "new" : "trending";
  const requested = params.get("sort");
  const sort = SORTS.some((s) => s.value === requested) ? (requested as MemeSort) : defaultSort;

  const category = categories?.find((c) => c.id === categoryId);
  const subcategory = category?.subcategories?.find((s) => s.id === subcategoryId);
  const missing = Boolean(categories && categoryId && (!category || (subcategoryId && !subcategory)));

  const categoryName = category && localized(category.name, category.nameAr);
  const subcategoryName = subcategory && localized(subcategory.name, subcategory.nameAr);
  const listingName = subcategoryName ? `${subcategoryName} – ${categoryName}` : categoryName;
  const listingCount = subcategory ? subcategory.memeCount : category?.memeCount;

  useSeo(
    !categoryId
      ? { page: "home", path: "/" }
      : listingName && !missing
        ? {
            page: "category",
            path: categoryPath(categoryId, subcategoryId),
            vars: { name: listingName },
            // An empty listing has nothing to rank (the server sends the same tag).
            noindex: listingCount === 0,
          }
        : null,
  );

  if (missing) return <NotFound />;
  // It exists, but only in another language (e.g. the visitor just switched): step up to what this one has.
  if (!inLanguage(lang, category, subcategory)) {
    return <Navigate to={subcategory && inLanguage(lang, category) ? categoryPath(categoryId) : "/"} replace />;
  }
  // Searches used to live at /?q=…
  const oldSearch = !categoryId && params.get("q");
  if (oldSearch) return <Navigate to={`/search?q=${encodeURIComponent(oldSearch)}`} replace />;

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header />

      <main>
        {!categoryId && <Hero />}

        <section id="feed" className="container mx-auto scroll-mt-20 px-4 pb-8">
          {categoryId ? (
            <div className="mb-4 pt-8">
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
                    {seoText(lang, "category", { name: listingName }).description}
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="mb-4">
              <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{t("feed.trending")}</h2>
            </div>
          )}

          <CategoryNav selectedCategory={categoryId} selectedSubcategory={subcategoryId} />

          <SortTabs sort={sort} defaultSort={defaultSort} />

          <MemeGrid selectedCategory={categoryId} selectedSubcategory={subcategoryId} sort={sort} />
        </section>

        {!categoryId && <StickerPromo />}
        {!categoryId && <Faq />}
      </main>

      <Footer />
    </div>
  );
};

export default Index;
