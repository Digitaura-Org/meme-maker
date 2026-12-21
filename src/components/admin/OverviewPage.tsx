import { Link } from "react-router-dom";
import { ArrowRight, Download, FolderTree, Heart, Image, LayoutGrid, Tags, type LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { useAdminData } from "./AdminData";
import { MemeThumb, PageHeader } from "./shared";
import type { Meme } from "@/lib/api";

export const StatCard = ({
  label,
  value,
  icon: Icon,
  tone,
  to,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: string;
  to?: string;
}) => {
  const body = (
    <div className="brut brut-hover flex h-full items-center gap-4 p-5">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-ink ${tone}`}>
        <Icon className="h-5 w-5" strokeWidth={2.5} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="font-display text-3xl font-extrabold leading-tight">{value}</p>
      </div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
};

const MemeList = ({ title, memes, metric }: { title: string; memes: Meme[]; metric: "downloads" | "date" }) => {
  const { t, localized, formatNumber } = useI18n();
  return (
    <div className="brut overflow-hidden">
      <div className="flex items-center justify-between border-b-2 border-ink px-5 py-3">
        <h2 className="font-extrabold">{title}</h2>
        <Link to="/admin/memes" className="inline-flex items-center gap-1 text-xs font-bold hover:underline">
          {t("dash.viewAll")}
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </div>
      {memes.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t("dash.noData")}</p>
      ) : (
        <ul className="divide-y-2 divide-ink/10">
          {memes.map((meme, i) => (
            <li key={meme.id} className="flex items-center gap-3 px-5 py-3">
              {metric === "downloads" && <span className="w-5 font-display text-lg font-extrabold text-muted-foreground">{i + 1}</span>}
              <MemeThumb meme={meme} className="h-10 w-10" />
              <p className="min-w-0 flex-1 truncate text-sm font-semibold">{localized(meme.title, meme.titleAr) || meme.titleAr || t("admin.untitled")}</p>
              <span className="flex shrink-0 items-center gap-3 text-xs font-semibold text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5 text-accent" /> {formatNumber(meme.likes)}
                </span>
                <span className="flex items-center gap-1">
                  <Download className="h-3.5 w-3.5" /> {formatNumber(meme.downloads)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const OverviewPage = () => {
  const { t, localized, formatNumber } = useI18n();
  const { categories, subcategories, memes, templates, loading } = useAdminData();

  const totalLikes = memes.reduce((sum, m) => sum + (m.likes || 0), 0);
  const totalDownloads = memes.reduce((sum, m) => sum + (m.downloads || 0), 0);
  const top = [...memes].sort((a, b) => b.downloads - a.downloads).slice(0, 5);
  const latest = memes.slice(0, 5);
  const perCategory = categories
    .map((c) => ({ category: c, count: memes.filter((m) => m.category_id === c.id).length }))
    .sort((a, b) => b.count - a.count);
  const maxCount = Math.max(1, ...perCategory.map((p) => p.count));
  const fmt = (n: number) => (loading ? "—" : formatNumber(n));

  return (
    <>
      <PageHeader title={t("dash.overview")} description={t("dash.overviewDesc")} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label={t("admin.tabMemes")} value={fmt(memes.length)} icon={Image} tone="bg-primary" to="/admin/memes" />
        <StatCard label={t("admin.tabCategories")} value={fmt(categories.length)} icon={Tags} tone="bg-sky" to="/admin/categories" />
        <StatCard label={t("admin.tabSubcategories")} value={fmt(subcategories.length)} icon={FolderTree} tone="bg-violet text-white" to="/admin/subcategories" />
        <StatCard label={t("admin.tabTemplates")} value={fmt(templates.length)} icon={LayoutGrid} tone="bg-mint" to="/admin/templates" />
        <StatCard label={t("dash.totalLikes")} value={fmt(totalLikes)} icon={Heart} tone="bg-accent text-white" />
        <StatCard label={t("dash.totalDownloads")} value={fmt(totalDownloads)} icon={Download} tone="bg-card" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <MemeList title={t("dash.topMemes")} memes={top} metric="downloads" />
        <MemeList title={t("dash.recentMemes")} memes={latest} metric="date" />

        <div className="brut overflow-hidden">
          <div className="border-b-2 border-ink px-5 py-3">
            <h2 className="font-extrabold">
              {t("admin.tabMemes")} · {t("admin.tabCategories")}
            </h2>
          </div>
          {perCategory.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t("dash.noData")}</p>
          ) : (
            <ul className="space-y-3 px-5 py-4">
              {perCategory.map(({ category, count }) => (
                <li key={category.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="truncate font-semibold">
                      {category.icon} {localized(category.name, category.nameAr)}
                    </span>
                    <span className="font-bold tabular-nums">{formatNumber(count)}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full border-2 border-ink bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(count / maxCount) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
};

export default OverviewPage;
