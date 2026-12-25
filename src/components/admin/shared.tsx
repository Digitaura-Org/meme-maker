import { useState, type FormEvent, type ReactNode } from "react";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import { getFileUrl, type Meme } from "@/lib/api";

export const inputClass = "border-2 border-ink/20 bg-card focus-visible:border-ink focus-visible:ring-0";

export function PageHeader({
  title,
  description,
  onAdd,
  addLabel,
}: {
  title: string;
  description?: string;
  onAdd?: () => void;
  addLabel?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {onAdd && (
        <Button variant="gold" onClick={onAdd}>
          <Plus />
          {addLabel}
        </Button>
      )}
    </div>
  );
}

export function SearchInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  return (
    <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
      <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("dash.search")}
        className="h-10 w-full rounded-xl border-2 border-ink bg-card pe-3 ps-9 text-sm focus:shadow-brut-sm focus:outline-none"
      />
    </div>
  );
}

export function Toolbar({ children, count }: { children: ReactNode; count: number }) {
  const { t, formatNumber } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-2 border-b-2 border-ink p-3">
      {children}
      <span className="ms-auto text-xs font-semibold text-muted-foreground">
        {t("dash.items", { count: formatNumber(count) })}
      </span>
    </div>
  );
}

/** Card wrapper for a list: toolbar on top, table below, empty state when no rows. */
export function TablePanel({
  toolbar,
  head,
  children,
  empty,
  loading,
}: {
  toolbar: ReactNode;
  head: ReactNode;
  children: ReactNode;
  empty: boolean;
  loading: boolean;
}) {
  const { t } = useI18n();
  return (
    <div className="brut overflow-hidden">
      {toolbar}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-secondary/70 text-start text-xs uppercase tracking-wider text-muted-foreground">
            <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:font-bold">{head}</tr>
          </thead>
          <tbody className="divide-y-2 divide-ink/10 [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle">
            {loading ? (
              [0, 1, 2, 3].map((i) => (
                <tr key={i}>
                  <td colSpan={20}>
                    <div className="h-8 animate-pulse rounded-lg bg-secondary" />
                  </td>
                </tr>
              ))
            ) : empty ? (
              <tr>
                <td colSpan={20} className="py-14 text-center text-muted-foreground">
                  <div className="mb-2 text-4xl">🗂️</div>
                  {t("dash.noResults")}
                </td>
              </tr>
            ) : (
              children
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex justify-end gap-1.5">
      <button
        onClick={onEdit}
        title={t("dash.edit")}
        aria-label={t("dash.edit")}
        className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-card transition-colors hover:bg-primary"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={onDelete}
        title={t("dash.delete")}
        aria-label={t("dash.delete")}
        className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-card transition-colors hover:bg-destructive hover:text-white"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function NameCell({ name, nameAr, icon }: { name: string; nameAr?: string; icon?: string }) {
  return (
    <div className="flex items-center gap-3">
      {icon && (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink/15 bg-secondary text-lg">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate font-bold">{name}</p>
        {nameAr && nameAr !== name && (
          <p className="truncate text-xs text-muted-foreground" dir="rtl">
            {nameAr}
          </p>
        )}
      </div>
    </div>
  );
}

export function IdCell({ id }: { id: string }) {
  return (
    <code className="rounded-md bg-secondary px-1.5 py-0.5 text-xs" dir="ltr">
      {id.length > 14 ? `${id.slice(0, 8)}…` : id}
    </code>
  );
}

export function MemeThumb({ meme, className }: { meme: Pick<Meme, "type" | "url" | "thumbnail">; className?: string }) {
  const box = cn("h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 border-ink bg-secondary", className);
  if (meme.type === "video" && !meme.thumbnail) {
    return (
      <div className={box}>
        <video src={getFileUrl(meme.url)} muted preload="metadata" className="h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div className={box}>
      <img src={getFileUrl(meme.thumbnail || meme.url)} alt="" loading="lazy" className="h-full w-full object-cover" />
    </div>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  className,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor} className="font-semibold">
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Add/edit form. Fields sit in two columns on wider screens; give one FULL_ROW to span both. */
export const FULL_ROW = "md:col-span-2";

export function FormDialog({
  open,
  onOpenChange,
  title,
  isEdit,
  saving,
  onSubmit,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  isEdit: boolean;
  saving: boolean;
  onSubmit: () => void;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-2xl border-2 border-ink p-0 shadow-brut-lg sm:rounded-2xl">
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <DialogHeader className="border-b-2 border-ink/10 py-4 pe-12 ps-5 text-start sm:ps-6 sm:text-start">
            <DialogTitle className="font-display text-2xl font-extrabold">{title}</DialogTitle>
            <DialogDescription className="sr-only">{title}</DialogDescription>
          </DialogHeader>
          <div className="grid min-h-0 grid-cols-1 items-start gap-x-5 gap-y-4 overflow-y-auto px-5 py-5 sm:px-6 md:grid-cols-2">{children}</div>
          <DialogFooter className="flex-row gap-2 border-t-2 border-ink/10 px-5 py-4 sm:justify-start sm:gap-2 sm:space-x-0 sm:px-6">
            <Button type="submit" variant="gold" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />}
              {saving ? t("dash.saving") : isEdit ? t("dash.save") : t("dash.create")}
            </Button>
            <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
              {t("dash.cancel")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface ConfirmRequest {
  name: string;
  description?: string;
  action: () => Promise<void>;
}

/** Returns a `confirm(request)` function and the dialog element to render. */
export function useConfirmDelete() {
  const { t } = useI18n();
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [busy, setBusy] = useState(false);

  const element = (
    <AlertDialog open={request !== null} onOpenChange={(open) => !open && !busy && setRequest(null)}>
      <AlertDialogContent className="rounded-2xl border-2 border-ink shadow-brut-lg">
        <AlertDialogHeader className="text-start sm:text-start">
          <AlertDialogTitle className="font-display text-xl font-extrabold">
            {t("dash.confirmTitle", { name: request?.name ?? "" })}
          </AlertDialogTitle>
          <AlertDialogDescription>{request?.description ?? t("dash.confirmText")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start sm:gap-2">
          <AlertDialogAction
            disabled={busy}
            className="border-2 border-ink bg-destructive font-bold text-white hover:bg-destructive/90"
            onClick={async (e) => {
              e.preventDefault();
              if (!request) return;
              setBusy(true);
              try {
                await request.action();
                setRequest(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="animate-spin" />}
            {t("dash.delete")}
          </AlertDialogAction>
          <AlertDialogCancel disabled={busy} className="mt-0 border-2 border-ink">
            {t("dash.cancel")}
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirm: setRequest, element };
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
