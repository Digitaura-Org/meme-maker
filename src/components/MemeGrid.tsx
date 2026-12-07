import { useEffect, useState } from "react";
import MemeCard from "./MemeCard";
import { memesApi, type Meme } from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";

interface MemeGridProps {
  selectedCategory?: string;
  selectedSubcategory?: string;
  searchQuery: string;
}

const GRID = "columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5 [&>*]:mb-4 [&>*]:break-inside-avoid";

export const MemeColumns = ({ memes }: { memes: Meme[] }) => (
  <div className={GRID}>
    {memes.map((meme, index) => (
      <div key={meme.id} className="animate-scale-in opacity-0" style={{ animationDelay: `${Math.min(index, 15) * 0.04}s` }}>
        <MemeCard meme={meme} />
      </div>
    ))}
  </div>
);

const MemeGrid = ({ selectedCategory, selectedSubcategory, searchQuery }: MemeGridProps) => {
  const { t } = useI18n();
  const [memes, setMemes] = useState<Meme[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    const timer = setTimeout(() => {
      memesApi
        .getAll({
          category: selectedCategory,
          subcategory: selectedSubcategory,
          search: searchQuery || undefined,
        })
        .then((data) => !cancelled && setMemes(data))
        .catch((err) => {
          console.error("Failed to fetch memes:", err);
          if (!cancelled) setFailed(true);
        })
        .finally(() => !cancelled && setLoading(false));
    }, searchQuery ? 250 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedCategory, selectedSubcategory, searchQuery]);

  if (loading) {
    return (
      <div className={GRID}>
        {[220, 280, 200, 260, 240, 300, 210, 250, 230, 270].map((h, i) => (
          <div key={i} className="animate-pulse rounded-2xl border-2 border-ink/10 bg-secondary" style={{ height: h }} />
        ))}
      </div>
    );
  }

  if (failed || memes.length === 0) {
    return (
      <div className="brut mx-auto max-w-md px-6 py-14 text-center">
        <div className="mb-4 text-6xl">{failed ? "🫠" : "🔍"}</div>
        <h3 className="mb-2 text-xl font-extrabold">{failed ? t("feed.errorTitle") : t("feed.emptyTitle")}</h3>
        <p className="text-muted-foreground">{failed ? t("feed.errorText") : t("feed.emptyText")}</p>
      </div>
    );
  }

  return <MemeColumns memes={memes} />;
};

export default MemeGrid;
