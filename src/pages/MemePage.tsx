import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Download, Heart, Wand2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import MemeCard from "@/components/MemeCard";
import ReportDialog from "@/components/ReportForm";
import { Button } from "@/components/ui/button";
import { useCategories } from "@/hooks/use-categories";
import { useMemeActions } from "@/hooks/use-meme-actions";
import { useI18n } from "@/i18n/I18nProvider";
import { getFileUrl, memesApi, type Meme } from "@/lib/api";
import { inLanguage, sharedLangs } from "@/lib/audience";
import { categoryPath, memePath, useSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";
import NotFound from "./NotFound";

const RELATED_COUNT = 10;

const MemeDetails = ({ meme }: { meme: Meme }) => {
  const { t, lang, localized, formatNumber } = useI18n();
  const { title, shownTitle, fileUrl, liked, likes, downloads, toggleLike, actions, shareTargets } = useMemeActions(meme);
  const { data: categories, isPending } = useCategories();
  const category = categories?.find((c) => c.id === meme.category_id);
  const categoryName = category && localized(category.name, category.nameAr);

  const { data: sameCategory = [] } = useQuery({
    queryKey: ["memes", "related", lang, meme.category_id],
    queryFn: () => memesApi.getAll({ lang, category: meme.category_id, limit: RELATED_COUNT + 1 }),
  });
  const related = sameCategory.filter((m) => m.id !== meme.id).slice(0, RELATED_COUNT);

  const subcategory = category?.subcategories?.find((s) => s.id === meme.subcategory_id);
  useSeo(
    isPending
      ? null
      : {
          page: shownTitle ? "meme" : "untitledMeme",
          path: memePath(meme.id),
          vars: { title, name: categoryName ?? t("brand.name") },
          langs: sharedLangs(meme, category, subcategory),
        },
  );

  return (
    <>
      {/* The title is the h1 below, so the trail stops at the category. */}
      {category && inLanguage(lang, category) && <Breadcrumbs items={[{ label: categoryName, to: categoryPath(category.id) }]} />}

      <article className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="brut overflow-hidden bg-secondary">
          {meme.type === "video" ? (
            <video
              src={fileUrl}
              poster={meme.thumbnail ? getFileUrl(meme.thumbnail) : undefined}
              controls
              preload="metadata"
              className="mx-auto block max-h-[75vh] w-full"
            />
          ) : (
            <img src={fileUrl} alt={title} className="mx-auto block max-h-[75vh] w-full object-contain" />
          )}
        </div>

        <div>
          {/* Without a visible title the heading is only for screen readers. */}
          <h1 className={shownTitle ? "mb-4 text-3xl font-extrabold tracking-tight [overflow-wrap:anywhere] md:text-4xl" : "sr-only"}>{title}</h1>
          <div className="flex items-center gap-4 text-sm font-semibold text-muted-foreground">
            <button
              onClick={toggleLike}
              aria-pressed={liked}
              aria-label={t("card.like")}
              className={cn(
                "flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1.5 font-bold text-foreground transition-colors",
                liked ? "bg-accent text-white" : "bg-card hover:bg-accent/15",
              )}
            >
              <Heart className={cn("h-4 w-4", liked && "fill-current")} />
              {formatNumber(likes)}
            </button>
            <span className="flex items-center gap-1.5">
              <Download className="h-4 w-4" /> {formatNumber(downloads)}
            </span>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {actions.map(({ icon: Icon, label, onClick }, i) => (
              <Button key={label} variant={i === 0 ? "gold" : "outline"} size="lg" onClick={onClick}>
                <Icon />
                {label}
              </Button>
            ))}
          </div>

          <div className="mt-6">
            <p className="field-label mb-2">{t("meme.shareOn")}</p>
            <div className="flex flex-wrap gap-2">
              {shareTargets.map(({ name, icon: Icon, onClick }) => (
                <Button key={name} variant="outline" size="sm" onClick={onClick}>
                  <Icon />
                  {name}
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-dashed border-ink/25 p-4">
            <p className="text-sm font-semibold">{t("meme.makeOwnText")}</p>
            <Button variant="pink" size="sm" asChild>
              <Link to="/generator">
                <Wand2 />
                {t("nav.createMeme")}
              </Link>
            </Button>
          </div>

          <div className="mt-6">
            <ReportDialog memeId={meme.id} />
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-2xl font-extrabold tracking-tight md:text-3xl">{t("meme.related")}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {related.map((m) => (
              <MemeCard key={m.id} meme={m} />
            ))}
          </div>
        </section>
      )}
    </>
  );
};

const MemePage = () => {
  const { id = "" } = useParams();
  const { t } = useI18n();
  const { data: meme, isError } = useQuery({ queryKey: ["meme", id], queryFn: () => memesApi.getById(id) });

  if (meme === null) return <NotFound />;

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {meme ? (
          <MemeDetails key={meme.id} meme={meme} />
        ) : isError ? (
          <div className="brut mx-auto max-w-md px-6 py-14 text-center">
            <div className="mb-4 text-6xl">🫠</div>
            <h1 className="mb-2 text-xl font-extrabold">{t("feed.errorTitle")}</h1>
            <p className="text-muted-foreground">{t("feed.errorText")}</p>
          </div>
        ) : (
          <div className="h-[60vh] animate-pulse rounded-2xl border-2 border-ink/10 bg-secondary" />
        )}
      </main>
      <Footer />
    </div>
  );
};

export default MemePage;
