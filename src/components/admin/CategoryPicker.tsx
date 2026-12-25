import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/I18nProvider";
import { useAdminData } from "./AdminData";
import { FULL_ROW, Field, inputClass } from "./shared";

/** Category select plus an optional subcategory select for the chosen category. */
const CategoryPicker = ({
  categoryId,
  subcategoryId,
  onChange,
}: {
  categoryId: string;
  subcategoryId: string;
  onChange: (categoryId: string, subcategoryId: string) => void;
}) => {
  const { t, localized } = useI18n();
  const { categories, categoryById } = useAdminData();
  const subs = categoryById(categoryId)?.subcategories ?? [];

  return (
    <div className={cn("grid gap-x-5 gap-y-4 sm:grid-cols-2", FULL_ROW)}>
      <Field label={t("dash.category")}>
        <Select value={categoryId} onValueChange={(v) => onChange(v, "")}>
          <SelectTrigger className={inputClass}>
            <SelectValue placeholder={t("admin.selectCategory")} />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon} {localized(c.name, c.nameAr)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label={t("admin.subcategoryOptional")}>
        <Select
          value={subcategoryId || "none"}
          onValueChange={(v) => onChange(categoryId, v === "none" ? "" : v)}
          disabled={subs.length === 0}
        >
          <SelectTrigger className={inputClass}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{t("admin.none")}</SelectItem>
            {subs.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {localized(s.name, s.nameAr)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
};

export default CategoryPicker;
