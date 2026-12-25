import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { subcategoriesApi } from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
import { useAdminData, type SubcategoryRow } from "./AdminData";
import { AudienceFields, BlockedNote, DEFAULT_AUDIENCE, LanguageBadge, VisibleSwitch } from "./audience";
import {
  Field,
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

const EMPTY = { categoryId: "", id: "", name: "", nameAr: "", ...DEFAULT_AUDIENCE };

const SubcategoriesPage = () => {
  const { t, localized } = useI18n();
  const { categories, subcategories, memes, loading, reload, categoryById } = useAdminData();
  const { confirm, element: confirmDialog } = useConfirmDelete();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editing, setEditing] = useState<SubcategoryRow | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subcategories.filter(
      (s) =>
        (categoryFilter === "all" || s.category.id === categoryFilter) &&
        (!q || [s.id, s.name, s.nameAr].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [subcategories, query, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, categoryId: categoryFilter !== "all" ? categoryFilter : "" });
    setOpen(true);
  };

  const openEdit = (sub: SubcategoryRow) => {
    setEditing(sub);
    setForm({ categoryId: sub.category.id, id: sub.id, name: sub.name, nameAr: sub.nameAr, language: sub.language, visible: sub.visible });
    setOpen(true);
  };

  const save = async () => {
    if (!form.categoryId) {
      toast.error(t("admin.selectCategory"));
      return;
    }
    setSaving(true);
    const { categoryId, id, ...fields } = form;
    try {
      if (editing) {
        await subcategoriesApi.update(editing.id, fields);
        toast.success(t("dash.saved"));
      } else {
        await subcategoriesApi.create(categoryId, { id, ...fields });
        toast.success(t("dash.created"));
      }
      await reload();
      setOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, editing ? t("dash.saveFailed") : t("admin.createSubFailed")));
    } finally {
      setSaving(false);
    }
  };

  const remove = (sub: SubcategoryRow) =>
    confirm({
      name: sub.name,
      action: async () => {
        try {
          await subcategoriesApi.delete(sub.id);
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
        title={t("admin.tabSubcategories")}
        description={t("admin.createSubDesc")}
        onAdd={openCreate}
        addLabel={t("dash.addSubcategory")}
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
            <th>{t("dash.id")}</th>
            <th>{t("dash.category")}</th>
            <th>{t("admin.tabMemes")}</th>
            <th>{t("admin.language")}</th>
            <th>{t("admin.onSite")}</th>
            <th className="w-24 !text-end">{t("dash.actions")}</th>
          </>
        }
      >
        {rows.map((sub) => (
          <tr key={sub.id} className="transition-colors hover:bg-primary/10">
            <td>
              <NameCell name={sub.name} nameAr={sub.nameAr} />
            </td>
            <td>
              <IdCell id={sub.id} />
            </td>
            <td>
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink/15 bg-secondary px-2.5 py-0.5 text-xs font-semibold">
                {sub.category.icon} {localized(sub.category.name, sub.category.nameAr)}
              </span>
            </td>
            <td className="font-semibold">{memes.filter((m) => m.subcategory_id === sub.id).length}</td>
            <td>
              <LanguageBadge language={sub.language} />
            </td>
            <td>
              <VisibleSwitch
                name={sub.name}
                visible={sub.visible}
                onSave={(visible) => subcategoriesApi.update(sub.id, { visible }).then(reload)}
              />
              <BlockedNote item={sub} parents={[sub.category]} />
            </td>
            <td>
              <RowActions onEdit={() => openEdit(sub)} onDelete={() => remove(sub)} />
            </td>
          </tr>
        ))}
      </TablePanel>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t("dash.editSubcategory") : t("dash.addSubcategory")}
        isEdit={Boolean(editing)}
        saving={saving}
        onSubmit={save}
      >
        <Field label={t("dash.category")} hint={editing ? t("dash.parentLocked") : undefined}>
          <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })} disabled={Boolean(editing)}>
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
        <Field label={t("admin.subId")} htmlFor="sub-id" hint={editing ? t("dash.idLocked") : undefined}>
          <Input
            id="sub-id"
            dir="ltr"
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
            placeholder={t("admin.subIdPh")}
            disabled={Boolean(editing)}
            required
            className={inputClass}
          />
        </Field>
        <Field label={t("admin.nameEn")} htmlFor="sub-name">
          <Input id="sub-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("admin.subNamePh")} required className={inputClass} />
        </Field>
        <Field label={t("admin.nameAr")} htmlFor="sub-nameAr" hint={t("admin.nameArHint")}>
          <Input id="sub-nameAr" dir="rtl" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} required className={inputClass} />
        </Field>
        <AudienceFields
          id="sub"
          value={form}
          onChange={({ language, visible }) => setForm({ ...form, language, visible })}
          parents={[categoryById(form.categoryId)]}
        />
      </FormDialog>

      {confirmDialog}
    </>
  );
};

export default SubcategoriesPage;
