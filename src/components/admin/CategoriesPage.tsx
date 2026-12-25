import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { categoriesApi, type Category } from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
import { useAdminData } from "./AdminData";
import { AudienceFields, DEFAULT_AUDIENCE, LanguageBadge, VisibleSwitch } from "./audience";
import {
  Field,
  FULL_ROW,
  FormDialog,
  IdCell,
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

const EMPTY = { id: "", name: "", nameAr: "", icon: "", ...DEFAULT_AUDIENCE };

const CategoriesPage = () => {
  const { t } = useI18n();
  const { categories, memes, loading, reload } = useAdminData();
  const { confirm, element: confirmDialog } = useConfirmDelete();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter(
      (c) => !q || [c.id, c.name, c.nameAr].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [categories, query]);

  const memeCount = (id: string) => memes.filter((m) => m.category_id === id).length;

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm({ id: category.id, name: category.name, nameAr: category.nameAr, icon: category.icon, language: category.language, visible: category.visible });
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) {
        const { id: _, ...updates } = form;
        await categoriesApi.update(editing.id, updates);
        toast.success(t("dash.saved"));
      } else {
        await categoriesApi.create(form);
        toast.success(t("dash.created"));
      }
      await reload();
      setOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, editing ? t("dash.saveFailed") : t("admin.createCategoryFailed")));
    } finally {
      setSaving(false);
    }
  };

  const remove = (category: Category) =>
    confirm({
      name: category.name,
      description: t("dash.confirmCategory"),
      action: async () => {
        try {
          await categoriesApi.delete(category.id);
          toast.success(t("dash.deleted"));
          await reload();
        } catch (error) {
          toast.error(errorMessage(error, t("admin.deleteCategoryFailed")));
        }
      },
    });

  return (
    <>
      <PageHeader title={t("admin.tabCategories")} description={t("admin.manageCategories")} onAdd={openCreate} addLabel={t("dash.addCategory")} />

      <TablePanel
        loading={loading}
        empty={rows.length === 0}
        toolbar={
          <Toolbar count={rows.length}>
            <SearchInput value={query} onChange={setQuery} />
          </Toolbar>
        }
        head={
          <>
            <th>{t("dash.name")}</th>
            <th>{t("dash.id")}</th>
            <th>{t("admin.tabSubcategories")}</th>
            <th>{t("admin.tabMemes")}</th>
            <th>{t("admin.language")}</th>
            <th>{t("admin.onSite")}</th>
            <th className="w-24 !text-end">{t("dash.actions")}</th>
          </>
        }
      >
        {rows.map((category) => (
          <tr key={category.id} className="transition-colors hover:bg-primary/10">
            <td>
              <NameCell name={category.name} nameAr={category.nameAr} icon={category.icon} />
            </td>
            <td>
              <IdCell id={category.id} />
            </td>
            <td className="font-semibold">{category.subcategories?.length ?? 0}</td>
            <td className="font-semibold">{memeCount(category.id)}</td>
            <td>
              <LanguageBadge language={category.language} />
            </td>
            <td>
              <VisibleSwitch
                name={category.name}
                visible={category.visible}
                onSave={(visible) => categoriesApi.update(category.id, { visible }).then(reload)}
              />
            </td>
            <td>
              <RowActions onEdit={() => openEdit(category)} onDelete={() => remove(category)} />
            </td>
          </tr>
        ))}
      </TablePanel>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t("dash.editCategory") : t("dash.addCategory")}
        isEdit={Boolean(editing)}
        saving={saving}
        onSubmit={save}
      >
        <Field label={t("admin.categoryId")} htmlFor="cat-id" className={FULL_ROW} hint={editing ? t("dash.idLocked") : undefined}>
          <Input
            id="cat-id"
            dir="ltr"
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
            placeholder={t("admin.categoryIdPh")}
            disabled={Boolean(editing)}
            required
            className={inputClass}
          />
        </Field>
        <div className="grid grid-cols-[1fr_96px] gap-3">
          <Field label={t("admin.nameEn")} htmlFor="cat-name">
            <Input id="cat-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("admin.nameEnPh")} required className={inputClass} />
          </Field>
          <Field label={t("dash.icon")} htmlFor="cat-icon">
            <Input id="cat-icon" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="😂" required className={`${inputClass} text-center text-lg`} />
          </Field>
        </div>
        <Field label={t("admin.nameAr")} htmlFor="cat-nameAr" hint={t("admin.nameArHint")}>
          <Input id="cat-nameAr" dir="rtl" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} required className={inputClass} />
        </Field>
        <AudienceFields id="cat" value={form} onChange={({ language, visible }) => setForm({ ...form, language, visible })} />
      </FormDialog>

      {confirmDialog}
    </>
  );
};

export default CategoriesPage;
