import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ImageOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { templatesApi, getFileUrl, type MemeTemplate } from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
import { useAdminData } from "./AdminData";
import CategoryPicker from "./CategoryPicker";
import {
  Field,
  FULL_ROW,
  FormDialog,
  NameCell,
  PageHeader,
  RowActions,
  SearchInput,
  TablePanel,
  Toolbar,
  errorMessage,
  inputClass,
  useConfirmDelete,
} from "./shared";

const EMPTY = { id: "", name: "", nameAr: "", image_url: "", category_id: "", subcategory_id: "" };

const TemplateImage = ({ src, className }: { src: string; className: string }) => {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <div className={`${className} flex items-center justify-center text-muted-foreground`}>
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return <img src={getFileUrl(src)} alt="" loading="lazy" onError={() => setBroken(true)} className={`${className} object-cover`} />;
};

const TemplatesPage = () => {
  const { t, localized } = useI18n();
  const { templates, categories, loading, reload, categoryById, subcategoryById } = useAdminData();
  const { confirm, element: confirmDialog } = useConfirmDelete();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editing, setEditing] = useState<MemeTemplate | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates.filter(
      (tpl) =>
        (categoryFilter === "all" || tpl.category_id === categoryFilter) &&
        (!q || [tpl.id, tpl.name, tpl.nameAr].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [templates, query, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, category_id: categoryFilter !== "all" ? categoryFilter : "" });
    setOpen(true);
  };

  const openEdit = (tpl: MemeTemplate) => {
    setEditing(tpl);
    setForm({
      id: tpl.id,
      name: tpl.name,
      nameAr: tpl.nameAr,
      image_url: tpl.image_url,
      category_id: tpl.category_id,
      subcategory_id: tpl.subcategory_id ?? "",
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.category_id) {
      toast.error(t("admin.selectCategory"));
      return;
    }
    setSaving(true);
    try {
      const fields = {
        name: form.name,
        nameAr: form.nameAr,
        image_url: form.image_url.trim(),
        category_id: form.category_id,
      };
      if (editing) {
        await templatesApi.update(editing.id, { ...fields, subcategory_id: form.subcategory_id });
        toast.success(t("dash.saved"));
      } else {
        await templatesApi.create({
          ...fields,
          subcategory_id: form.subcategory_id || undefined,
          ...(form.id.trim() ? { id: form.id.trim() } : {}),
        });
        toast.success(t("dash.created"));
      }
      await reload();
      setOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, editing ? t("dash.saveFailed") : t("admin.createTemplateFailed")));
    } finally {
      setSaving(false);
    }
  };

  const remove = (tpl: MemeTemplate) =>
    confirm({
      name: tpl.name,
      action: async () => {
        try {
          await templatesApi.delete(tpl.id);
          toast.success(t("dash.deleted"));
          await reload();
        } catch (error) {
          toast.error(errorMessage(error, t("dash.saveFailed")));
        }
      },
    });

  return (
    <>
      <PageHeader
        title={t("admin.tabTemplates")}
        description={t("admin.createTemplateDesc")}
        onAdd={openCreate}
        addLabel={t("dash.addTemplate")}
      />

      <TablePanel
        loading={loading}
        empty={rows.length === 0}
        toolbar={
          <Toolbar count={rows.length}>
            <SearchInput value={query} onChange={setQuery} />
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-10 w-auto min-w-[170px] rounded-xl border-2 border-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("dash.allCategories")}</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.icon} {localized(c.name, c.nameAr)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Toolbar>
        }
        head={
          <>
            <th>{t("dash.name")}</th>
            <th>{t("dash.category")}</th>
            <th>{t("dash.image")}</th>
            <th className="w-24 !text-end">{t("dash.actions")}</th>
          </>
        }
      >
        {rows.map((tpl) => {
          const category = categoryById(tpl.category_id);
          const sub = subcategoryById(tpl.subcategory_id);
          return (
            <tr key={tpl.id} className="transition-colors hover:bg-primary/10">
              <td>
                <div className="flex items-center gap-3">
                  <TemplateImage src={tpl.image_url} className="h-12 w-16 shrink-0 rounded-lg border-2 border-ink bg-secondary" />
                  <NameCell name={tpl.name} nameAr={tpl.nameAr} />
                </div>
              </td>
              <td className="text-xs">
                {category ? (
                  <>
                    <p className="font-semibold">
                      {category.icon} {localized(category.name, category.nameAr)}
                    </p>
                    {sub && <p className="text-muted-foreground">↳ {localized(sub.name, sub.nameAr)}</p>}
                  </>
                ) : (
                  tpl.category_id
                )}
              </td>
              <td>
                <a
                  href={getFileUrl(tpl.image_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="block max-w-[220px] truncate text-xs text-muted-foreground underline-offset-2 hover:underline"
                  dir="ltr"
                >
                  {tpl.image_url}
                </a>
              </td>
              <td>
                <RowActions onEdit={() => openEdit(tpl)} onDelete={() => remove(tpl)} />
              </td>
            </tr>
          );
        })}
      </TablePanel>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t("dash.editTemplate") : t("dash.addTemplate")}
        isEdit={Boolean(editing)}
        saving={saving}
        onSubmit={save}
      >
        {form.image_url.trim() && (
          <TemplateImage key={form.image_url.trim()} src={form.image_url.trim()} className={`h-40 w-full rounded-xl border-2 border-ink bg-secondary ${FULL_ROW}`} />
        )}
        <Field
          label={editing ? t("dash.id") : t("dash.optionalId")}
          htmlFor="tpl-id"
          className={FULL_ROW}
          hint={editing ? t("dash.idLocked") : t("dash.autoId")}
        >
          <Input id="tpl-id" dir="ltr" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} disabled={Boolean(editing)} className={inputClass} />
        </Field>
        <Field label={t("admin.nameEn")} htmlFor="tpl-name">
          <Input id="tpl-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("admin.templateNamePh")} required className={inputClass} />
        </Field>
        <Field label={t("admin.nameAr")} htmlFor="tpl-nameAr" hint={t("admin.nameArHint")}>
          <Input id="tpl-nameAr" dir="rtl" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} required className={inputClass} />
        </Field>
        <CategoryPicker
          categoryId={form.category_id}
          subcategoryId={form.subcategory_id}
          onChange={(category_id, subcategory_id) => setForm({ ...form, category_id, subcategory_id })}
        />
        <Field label={t("admin.templateImageUrl")} htmlFor="tpl-image" className={FULL_ROW}>
          <Input id="tpl-image" dir="ltr" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://example.com/template.png" required className={inputClass} />
        </Field>
      </FormDialog>

      {confirmDialog}
    </>
  );
};

export default TemplatesPage;
