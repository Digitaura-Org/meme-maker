import { useQuery } from "@tanstack/react-query";
import { categoriesApi } from "@/lib/api";

/** Categories with their subcategories, shared by the nav, footer and pages. */
export const useCategories = () => useQuery({ queryKey: ["categories"], queryFn: categoriesApi.getAll });
