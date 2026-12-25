import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useCategories } from "@/hooks/use-categories";
import { useI18n } from "@/i18n/I18nProvider";
import { inLanguage } from "@/lib/audience";
import { categoryPath } from "@/lib/seo";

interface CategoryNavProps {
  selectedCategory?: string;
  selectedSubcategory?: string;
}

/** Real links, so visitors can share a category and search engines can find it. */
const CategoryNav = ({ selectedCategory, selectedSubcategory }: CategoryNavProps) => {
  const { t, lang, localized } = useI18n();
  const { data: allCategories = [], isPending } = useCategories();
  // Empty categories stay hidden until they get their first meme (the open one always shows).
  const categories = allCategories
    .filter((c) => inLanguage(lang, c) && (c.memeCount !== 0 || c.id === selectedCategory))
    .map((c) => ({ ...c, subcategories: c.subcategories?.filter((s) => inLanguage(lang, s)) }));
  const activeCategory = categories.find((c) => c.id === selectedCategory);
  const subcategories = activeCategory?.subcategories?.filter((s) => s.memeCount !== 0 || s.id === selectedSubcategory) ?? [];

  return (
    <div className="z-40 -mx-4 mb-6 border-b-2 border-ink/10 bg-background/90 px-4 py-3 backdrop-blur-md md:sticky md:top-[74px]">
      <nav aria-label={t("admin.tabCategories")} className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {isPending ? (
          [80, 110, 96, 120].map((w, i) => (
            <div key={i} className="h-10 shrink-0 animate-pulse rounded-full bg-secondary" style={{ width: w }} />
          ))
        ) : (
          <>
            <Link to="/#feed" className="chip" data-active={!selectedCategory}>
              <span>🔥</span>
              <span>{t("categories.all")}</span>
            </Link>
            {categories.map((category) => {
              const active = selectedCategory === category.id;
              return (
                <Link
                  key={category.id}
                  to={categoryPath(category.id)}
                  className="chip"
                  data-active={active}
                  aria-current={active ? "page" : undefined}
                >
                  <span>{category.icon}</span>
                  <span>{localized(category.name, category.nameAr)}</span>
                  {Boolean(category.subcategories?.some((s) => s.memeCount !== 0)) && (
                    <ChevronDown className={`h-4 w-4 transition-transform ${active ? "rotate-180" : ""}`} />
                  )}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {activeCategory && subcategories.length ? (
        <div className="mt-3 flex animate-fade-in items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          <span className="me-1 shrink-0 text-sm font-semibold text-muted-foreground">{t("categories.filter")}</span>
          {subcategories.map((sub) => {
            const active = selectedSubcategory === sub.id;
            return (
              <Link
                key={sub.id}
                // Clicking the active filter clears it.
                to={categoryPath(activeCategory.id, active ? undefined : sub.id)}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-lg border-2 px-3 py-1.5 text-sm font-medium transition-colors ${
                  active ? "border-ink bg-primary text-ink" : "border-transparent bg-secondary hover:border-ink/30"
                }`}
              >
                {localized(sub.name, sub.nameAr)}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

export default CategoryNav;
