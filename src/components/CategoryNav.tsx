import { useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { categoriesApi, type Category } from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";

interface CategoryNavProps {
  selectedCategory: string;
  selectedSubcategory: string | null;
  onCategoryChange: (category: Category | null) => void;
  onSubcategoryChange: (subcategory: string | null) => void;
}

const CategoryNav = ({
  selectedCategory,
  selectedSubcategory,
  onCategoryChange,
  onSubcategoryChange,
}: CategoryNavProps) => {
  const { t, localized } = useI18n();
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoriesApi
      .getAll()
      .then(setCategories)
      .catch((error) => console.error("Failed to fetch categories:", error))
      .finally(() => setLoading(false));
  }, []);

  const activeCategory = categories.find((c) => c.id === selectedCategory);

  const selectAll = () => {
    onCategoryChange(null);
    onSubcategoryChange(null);
    setExpandedCategory(null);
  };

  const handleCategoryClick = (category: Category) => {
    onCategoryChange(category);
    onSubcategoryChange(null);
    setExpandedCategory(expandedCategory === category.id ? null : category.id);
  };

  return (
    <div className="z-40 -mx-4 mb-6 border-b-2 border-ink/10 bg-background/90 px-4 py-3 backdrop-blur-md md:sticky md:top-[74px]">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {loading ? (
          [80, 110, 96, 120].map((w, i) => (
            <div key={i} className="h-10 shrink-0 animate-pulse rounded-full bg-secondary" style={{ width: w }} />
          ))
        ) : (
          <>
            <button className="chip" data-active={selectedCategory === "all"} onClick={selectAll}>
              <span>🔥</span>
              <span>{t("categories.all")}</span>
            </button>
            {categories.map((category) => {
              const hasSubs = Boolean(category.subcategories?.length);
              return (
                <button
                  key={category.id}
                  onClick={() => handleCategoryClick(category)}
                  className="chip"
                  data-active={selectedCategory === category.id}
                  aria-expanded={hasSubs ? expandedCategory === category.id : undefined}
                >
                  <span>{category.icon}</span>
                  <span>{localized(category.name, category.nameAr)}</span>
                  {hasSubs && (
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${expandedCategory === category.id ? "rotate-180" : ""}`}
                    />
                  )}
                </button>
              );
            })}
          </>
        )}
      </div>

      {activeCategory?.subcategories?.length && expandedCategory === selectedCategory ? (
        <div className="mt-3 flex animate-fade-in items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          <span className="me-1 shrink-0 text-sm font-semibold text-muted-foreground">{t("categories.filter")}</span>
          {activeCategory.subcategories.map((sub) => (
            <button
              key={sub.id}
              onClick={() => onSubcategoryChange(sub.id === selectedSubcategory ? null : sub.id)}
              className={`shrink-0 rounded-lg border-2 px-3 py-1.5 text-sm font-medium transition-colors ${
                selectedSubcategory === sub.id
                  ? "border-ink bg-primary text-ink"
                  : "border-transparent bg-secondary hover:border-ink/30"
              }`}
            >
              {localized(sub.name, sub.nameAr)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default CategoryNav;
