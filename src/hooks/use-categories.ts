import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/i18n/I18nProvider";
import { categoriesApi } from "@/lib/api";

/**
 * Categories with their subcategories, shared by the nav, footer and pages. Includes those in
 * other languages (their pages can still be opened by link); lists filter with inLanguage().
 */
export const useCategories = () => {
  const { lang } = useI18n();
  return useQuery({ queryKey: ["categories", lang], queryFn: () => categoriesApi.getAll(lang) });
};
