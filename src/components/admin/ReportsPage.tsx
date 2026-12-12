import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Check, ExternalLink, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";
import type { TranslationKey } from "@/i18n/translations";
import { reportsApi, type Report } from "@/lib/api";
import { memePath } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { PageHeader } from "./shared";

/** Copyright and abuse reports sent from meme pages, /dmca and /contact. */
const ReportsPage = () => {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: reports = [], isPending, isError } = useQuery({ queryKey: ["activity", "reports"], queryFn: reportsApi.list });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["activity", "reports"] });

  const setStatus = async (report: Report, status: Report["status"]) => {
    try {
      await reportsApi.setStatus(report.id, status);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  const remove = async (report: Report) => {
    try {
      await reportsApi.delete(report.id);
      toast.success(t("reports.deleted"));
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <>
      <PageHeader title={t("admin.tabReports")} />
      {isPending ? (
        <div className="h-40 animate-pulse rounded-2xl bg-secondary" />
      ) : isError ? (
        <p className="text-destructive">{t("feed.errorTitle")}</p>
      ) : reports.length === 0 ? (
        <p className="text-muted-foreground">{t("reports.empty")}</p>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <article key={report.id} className={cn("brut p-4", report.status === "resolved" && "opacity-60")}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={cn(
                    "rounded-md border-2 border-ink px-2 py-0.5 text-xs font-bold",
                    report.status === "open" ? "bg-accent text-white" : "bg-secondary",
                  )}
                >
                  {t(report.status === "open" ? "reports.open" : "reports.resolved")}
                </span>
                <span className="font-bold">{t(`report.reason.${report.reason}` as TranslationKey)}</span>
                <span className="text-muted-foreground">{new Date(report.time).toLocaleString()}</span>
                <span className="text-muted-foreground" dir="ltr">{report.ip}</span>
              </div>
              <p className="mt-2 text-sm">
                {report.memeId ? (
                  <Link to={memePath(report.memeId)} target="_blank" className="inline-flex items-center gap-1 font-semibold underline">
                    {report.memeTitle ?? report.memeId}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                ) : report.url ? (
                  <a href={report.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all font-semibold underline" dir="ltr">
                    {report.url}
                  </a>
                ) : (
                  <span className="text-muted-foreground">{t("reports.noMeme")}</span>
                )}
              </p>
              {report.message && <p className="mt-2 whitespace-pre-wrap text-sm">{report.message}</p>}
              {report.email && (
                <p className="mt-2 text-sm">
                  <a href={`mailto:${report.email}`} className="underline" dir="ltr">{report.email}</a>
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {report.status === "open" ? (
                  <Button size="sm" variant="gold" onClick={() => void setStatus(report, "resolved")}>
                    <Check />
                    {t("reports.resolve")}
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => void setStatus(report, "open")}>
                    <RotateCcw />
                    {t("reports.reopen")}
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => void remove(report)} aria-label={t("admin.delete")}>
                  <Trash2 />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
};

export default ReportsPage;
