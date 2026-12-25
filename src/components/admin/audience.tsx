import { useState } from "react";
import { toast } from "sonner";
import { TriangleAlert } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES, type TranslationKey } from "@/i18n/translations";
import { sharedLangs, type Audience } from "@/lib/audience";
import { cn } from "@/lib/utils";
import { FULL_ROW, Field, errorMessage, inputClass } from "./shared";

export const DEFAULT_AUDIENCE: Audience = { language: "all", visible: true };

/** Why something set to show still doesn't appear on the site, because of what it sits in. */
function blockedBy(item: Audience, parents: (Audience | undefined)[]): TranslationKey | null {
  if (!item.visible) return null;
  if (parents.some((p) => p && !p.visible)) return "admin.parentHidden";
  return sharedLangs(item, ...parents).length === 0 ? "admin.languageConflict" : null;
}

export function SwitchField({
  id,
  label,
  hint,
  checked,
  onChange,
  className,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4 rounded-xl border-2 border-ink/20 p-3", className)}>
      <div>
        <Label htmlFor={id} className="font-semibold">
          {label}
        </Label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      {/* ltr: the switch's thumb slides to a fixed side */}
      <Switch id={id} dir="ltr" checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/** A note that the site leaves this out because of its category or subcategory. */
export function BlockedNote({ item, parents }: { item: Audience; parents: (Audience | undefined)[] }) {
  const { t } = useI18n();
  const reason = blockedBy(item, parents);
  if (!reason) return null;
  return (
    <p className={cn("mt-1 flex min-w-[12rem] items-start gap-1 text-xs font-semibold text-destructive", FULL_ROW)}>
      <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" /> {t(reason)}
    </p>
  );
}

/** The language select and "Show on the website" switch, for a form. */
export function AudienceFields({
  id,
  value,
  onChange,
  parents = [],
}: {
  id: string;
  value: Audience;
  onChange: (value: Audience) => void;
  /** The category and subcategory it sits in, which can also keep it off the site */
  parents?: (Audience | undefined)[];
}) {
  const { t } = useI18n();
  return (
    <>
      <Field label={t("admin.language")} htmlFor={`${id}-language`} hint={t("admin.languageHint")}>
        <Select value={value.language} onValueChange={(language) => onChange({ ...value, language: language as Audience["language"] })}>
          <SelectTrigger id={`${id}-language`} className={inputClass}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.allLanguages")}</SelectItem>
            {LANGUAGES.map((l) => (
              <SelectItem key={l.code} value={l.code}>
                {l.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <SwitchField
        id={`${id}-visible`}
        className="md:self-center"
        label={t("admin.showOnSite")}
        hint={t("admin.showOnSiteHint")}
        checked={value.visible}
        onChange={(visible) => onChange({ ...value, visible })}
      />
      <BlockedNote item={value} parents={parents} />
    </>
  );
}

export function LanguageBadge({ language }: { language: Audience["language"] }) {
  const { t } = useI18n();
  const known = LANGUAGES.find((l) => l.code === language);
  return (
    <span
      className={cn(
        "whitespace-nowrap rounded-md border-2 px-2 py-0.5 text-xs font-bold",
        known ? "border-ink bg-sky" : "border-ink/15 bg-secondary text-muted-foreground",
      )}
    >
      {known?.label ?? t("admin.allLanguages")}
    </span>
  );
}

/** Shows or hides a row on the site straight from the table. */
export function VisibleSwitch({ name, visible, onSave }: { name: string; visible: boolean; onSave: (visible: boolean) => Promise<unknown> }) {
  const { t } = useI18n();
  const [saving, setSaving] = useState(false);
  const change = async (next: boolean) => {
    setSaving(true);
    try {
      await onSave(next);
    } catch (error) {
      toast.error(errorMessage(error, t("dash.saveFailed")));
    } finally {
      setSaving(false);
    }
  };
  return <Switch dir="ltr" checked={visible} disabled={saving} onCheckedChange={change} aria-label={`${t("admin.showOnSite")}: ${name}`} />;
}
