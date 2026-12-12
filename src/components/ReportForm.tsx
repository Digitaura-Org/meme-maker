import { useState, type FormEvent } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/I18nProvider";
import type { TranslationKey } from "@/i18n/translations";
import { REPORT_REASONS, reportsApi, type ReportReason } from "@/lib/api";

/**
 * The report form. On a meme page it is tied to that meme; on /dmca it asks for a link (withUrl);
 * on /contact (when no email address is set) it is a plain message form.
 */
export const ReportForm = ({
  memeId,
  withUrl,
  defaultReason = "copyright",
  onSent,
}: {
  memeId?: string;
  withUrl?: boolean;
  defaultReason?: ReportReason;
  onSent?: () => void;
}) => {
  const { t } = useI18n();
  const [reason, setReason] = useState<ReportReason>(defaultReason);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await reportsApi.send({ memeId, reason, message: message.trim() || undefined, email: email.trim(), url: url.trim() || undefined });
      toast.success(t("report.sent"), { description: t("report.sentText") });
      setMessage("");
      setUrl("");
      onSent?.();
    } catch {
      toast.error(t("report.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="field-label mb-1">{t("report.reason")}</legend>
        {REPORT_REASONS.map((value) => (
          <label key={value} className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="radio"
              name="reason"
              value={value}
              checked={reason === value}
              onChange={() => setReason(value)}
              className="h-4 w-4 accent-[hsl(var(--accent))]"
            />
            {t(`report.reason.${value}` as TranslationKey)}
          </label>
        ))}
      </fieldset>
      {withUrl && (
        <div className="space-y-1.5">
          <Label htmlFor="report-url" className="font-semibold">{t("report.url")}</Label>
          <Input id="report-url" dir="ltr" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} className="border-2 border-ink" />
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="report-message" className="font-semibold">{t("report.message")}</Label>
        <Textarea
          id="report-message"
          rows={4}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("report.messagePh")}
          className="border-2 border-ink"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="report-email" className="font-semibold">{t("report.email")}</Label>
        <Input id="report-email" dir="ltr" type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} className="border-2 border-ink" />
      </div>
      <Button type="submit" variant="gold" disabled={busy}>
        <Flag />
        {t("report.send")}
      </Button>
    </form>
  );
};

/** A "Report" button that opens the form for one meme. */
const ReportDialog = ({ memeId }: { memeId: string }) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground hover:underline">
          <Flag className="h-4 w-4" />
          {t("meme.report")}
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-2 border-ink">
        <DialogHeader>
          <DialogTitle>{t("report.title")}</DialogTitle>
          <DialogDescription>{t("report.intro")}</DialogDescription>
        </DialogHeader>
        <ReportForm memeId={memeId} onSent={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};

export default ReportDialog;
