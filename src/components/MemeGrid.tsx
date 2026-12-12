import { useInfiniteQuery } from "@tanstack/react-query";
import MemeCard from "./MemeCard";
import { Button } from "@/components/ui/button";
import { memesApi, type Meme } from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";

export type MemeSort = "trending" | "new" | "top";

interface MemeGridProps {
  selectedCategory?: string;
  selectedSubcategory?: string;
  searchQuery?: string;
  sort?: MemeSort;
  /** Shown instead of the default "No memes found" card */
  empty?: React.ReactNode;
}

const PAGE_SIZE = 30;
const GRID = "columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5 [&>*]:mb-4 [&>*]:break-inside-avoid";

export const MemeColumns = ({ memes }: { memes: Meme[] }) => (
  <div className={GRID}>
    {memes.map((meme, index) => (
      <div key={meme.id} className="animate-scale-in opacity-0" style={{ animationDelay: `${Math.min(index % PAGE_SIZE, 15) * 0.04}s` }}>
        <MemeCard meme={meme} />
      </div>
    ))}
  </div>
);

/** A feed of memes, PAGE_SIZE at a time, with a "Load more" button. */
const MemeGrid = ({ selectedCategory, selectedSubcategory, searchQuery, sort = "new", empty }: MemeGridProps) => {
  const { t } = useI18n();
  const search = searchQuery?.trim() || undefined;
  const { data, isPending, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["memes", "feed", selectedCategory, selectedSubcategory, search, sort],
    queryFn: ({ pageParam }) =>
      memesApi.getAll({
        category: selectedCategory,
        subcategory: selectedSubcategory,
        search,
        sort,
        limit: PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => (lastPage.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE),
  });
  const memes = data?.pages.flat() ?? [];

  if (isPending) {
    return (
      <div className={GRID}>
        {[220, 280, 200, 260, 240].map((h, i) => (
          <div key={i} className="animate-pulse rounded-2xl border-2 border-ink/10 bg-secondary" style={{ height: h }} />
        ))}
      </div>
    );
  }

  if (isError || memes.length === 0) {
    if (!isError && empty) return <>{empty}</>;
    return (
      <div className="brut mx-auto max-w-md px-6 py-10 text-center">
        <div className="mb-4 text-6xl">{isError ? "🫠" : "🔍"}</div>
        <h3 className="mb-2 text-xl font-extrabold">{isError ? t("feed.errorTitle") : t("feed.emptyTitle")}</h3>
        <p className="text-muted-foreground">{isError ? t("feed.errorText") : t("feed.emptyText")}</p>
      </div>
    );
  }

  return (
    <>
      <MemeColumns memes={memes} />
      {hasNextPage && (
        <div className="mt-6 text-center">
          <Button variant="outline" size="lg" onClick={() => void fetchNextPage()} disabled={isFetchingNextPage}>
            {t("feed.loadMore")}
          </Button>
        </div>
      )}
    </>
  );
};

export default MemeGrid;
