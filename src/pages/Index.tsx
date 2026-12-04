import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import CategoryNav from "@/components/CategoryNav";
import MemeGrid from "@/components/MemeGrid";
import Footer from "@/components/Footer";
import { useI18n } from "@/i18n/I18nProvider";
import type { Category } from "@/lib/api";

const Index = () => {
  const { t, localized } = useI18n();
  const [params] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState<Category | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);

  useEffect(() => {
    const q = params.get("q");
    if (q !== null) setSearchQuery(q);
  }, [params]);

  const heading = category ? localized(category.name, category.nameAr) : t("feed.trending");

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main>
        <Hero />

        <section id="feed" className="container mx-auto scroll-mt-20 px-4 pb-8">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-3 text-3xl font-extrabold tracking-tight md:text-4xl">
                {category?.icon && <span>{category.icon}</span>}
                {heading}
              </h2>
              <p className="mt-1 text-sm font-medium text-muted-foreground">
                {searchQuery ? t("feed.resultsFor", { query: searchQuery }) : t("feed.newest")}
              </p>
            </div>
          </div>

          <CategoryNav
            selectedCategory={category?.id ?? "all"}
            selectedSubcategory={selectedSubcategory}
            onCategoryChange={setCategory}
            onSubcategoryChange={setSelectedSubcategory}
          />

          <MemeGrid
            selectedCategory={category?.id ?? "all"}
            selectedSubcategory={selectedSubcategory}
            searchQuery={searchQuery}
          />
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Index;
