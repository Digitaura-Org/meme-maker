import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  categoriesApi,
  memesApi,
  templatesApi,
  type Category,
  type Meme,
  type MemeTemplate,
  type Subcategory,
} from "@/lib/api";

export type SubcategoryRow = Subcategory & { category: Category };

interface AdminDataValue {
  categories: Category[];
  subcategories: SubcategoryRow[];
  memes: Meme[];
  templates: MemeTemplate[];
  loading: boolean;
  error: boolean;
  reload: () => Promise<void>;
  categoryById: (id?: string | null) => Category | undefined;
  subcategoryById: (id?: string | null) => SubcategoryRow | undefined;
}

const AdminDataContext = createContext<AdminDataValue | null>(null);

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [memes, setMemes] = useState<Meme[]>([]);
  const [templates, setTemplates] = useState<MemeTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const reload = useCallback(async () => {
    setError(false);
    try {
      const [cats, allMemes, tpls] = await Promise.all([
        categoriesApi.getAll(),
        memesApi.getAll(),
        templatesApi.getAll(),
      ]);
      setCategories(cats);
      setMemes(allMemes);
      setTemplates(tpls);
    } catch (err) {
      console.error("Admin data load failed:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const value = useMemo<AdminDataValue>(() => {
    const subcategories = categories.flatMap((category) =>
      (category.subcategories ?? []).map((sub) => ({ ...sub, category })),
    );
    return {
      categories,
      subcategories,
      memes,
      templates,
      loading,
      error,
      reload,
      categoryById: (id) => categories.find((c) => c.id === id),
      subcategoryById: (id) => subcategories.find((s) => s.id === id),
    };
  }, [categories, memes, templates, loading, error, reload]);

  return <AdminDataContext.Provider value={value}>{children}</AdminDataContext.Provider>;
}

export function useAdminData() {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error("useAdminData must be used inside <AdminDataProvider>");
  return ctx;
}
