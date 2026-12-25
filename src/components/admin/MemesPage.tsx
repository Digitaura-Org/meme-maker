import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download, Heart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { memesApi, getFileUrl, type Meme } from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES, type TranslationKey } from "@/i18n/translations";
import type { Audience } from "@/lib/audience";
import { cn } from "@/lib/utils";
import { useAdminData } from "./AdminData";
import CategoryPicker from "./CategoryPicker";
import { AudienceFields, BlockedNote, DEFAULT_AUDIENCE, LanguageBadge, SwitchField, VisibleSwitch } from "./audience";
import {
  Field,
  FULL_ROW,
  FormDialog,
  MemeThumb,
  PageHeader,
  RowActions,
  SearchInput,
  TablePanel,
  Toolbar,
  errorMessage,
  inputClass,
  useConfirmDelete,
} from "./shared";

type MemeType = Meme["type"];

const TYPES: { value: MemeType; label: TranslationKey; tone: string }[] = [
  { value: "image", label: "admin.typeImage", tone: "bg-primary" },
  { value: "gif", label: "admin.typeGif", tone: "bg-sky" },
  { value: "video", label: "admin.typeVideo", tone: "bg-accent text-white" },
  { value: "sticker", label: "admin.typeSticker", tone: "bg-mint" },
];

interface MemeForm extends Audience {
  type: MemeType;
  title: string;
  titleAr: string;
  showTitle: boolean;
  category_id: string;
  subcategory_id: string;
  source: "file" | "url";
  url: string;
  thumbnail: string;
}

const EMPTY: MemeForm = {
  type: "image",
  title: "",
  titleAr: "",
  showTitle: true,
  category_id: "",
  subcategory_id: "",
  source: "file",
  url: "",
  thumbnail: "",
  ...DEFAULT_AUDIENCE,
};

function typeFromFile(file: File): MemeType {
  if (file.type === "image/gif") return "gif";
  if (file.type.startsWith("video/")) return "video";
  return "image";
}

const MemesPage = () => {
  const { t, localized, formatNumber } = useI18n();
  const { memes, categories, loading, reload, categoryById, subcategoryById } = useAdminData();
  const { confirm, element: confirmDialog } = useConfirmDelete();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [languageFilter, setLanguageFilter] = useState("any");
  const [editing, setEditing] = useState<Meme | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<MemeForm>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return memes.filter(
      (m) =>
        (categoryFilter === "all" || m.category_id === categoryFilter) &&
        (typeFilter === "all" || m.type === typeFilter) &&
        (languageFilter === "any" || m.language === languageFilter) &&
        (!q || [m.id, m.title, m.titleAr].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [memes, query, categoryFilter, typeFilter, languageFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, category_id: categoryFilter !== "all" ? categoryFilter : "" });
    setFile(null);
    setOpen(true);
  };

  const openEdit = (meme: Meme) => {
    setEditing(meme);
    const isUpload = meme.url.startsWith("/uploads/");
    setForm({
      type: meme.type,
      title: meme.title,
      titleAr: meme.titleAr,
      showTitle: meme.showTitle,
      language: meme.language,
      visible: meme.visible,
      category_id: meme.category_id,
      subcategory_id: meme.subcategory_id ?? "",
      source: isUpload ? "file" : "url",
      url: isUpload ? "" : meme.url,
      thumbnail: isUpload ? "" : meme.thumbnail ?? "",
    });
    setFile(null);
    setOpen(true);
  };

  const save = async () => {
    if (!form.category_id) {
      toast.error(t("admin.selectCategory"));
      return;
    }
    if (!editing && form.source === "file" && !file) {
      toast.error(t("admin.fileOrUrl"));
      return;
    }
    if (form.source === "url" && !form.url.trim()) {
      toast.error(t("admin.fileOrUrl"));
      return;
    }

    setSaving(true);
    try {
      const base = {
        type: form.type,
        title: form.title.trim(),
        titleAr: form.titleAr.trim(),
        showTitle: form.showTitle,
        language: form.language,
        visible: form.visible,
        category_id: form.category_id,
      };
      if (editing) {
        await memesApi.update(editing.id, {
          ...base,
          subcategory_id: form.subcategory_id,
          ...(form.source === "url" ? { url: form.url.trim(), thumbnail: form.thumbnail.trim() } : {}),
          ...(form.source === "file" && file ? { file } : {}),
        });
        toast.success(t("dash.saved"));
      } else {
        await memesApi.create({
          ...base,
          subcategory_id: form.subcategory_id || undefined,
          url: form.source === "url" ? form.url.trim() : "",
          thumbnail: form.source === "url" ? form.thumbnail.trim() || undefined : undefined,
          file: form.source === "file" ? file ?? undefined : undefined,
        });
        toast.success(t("dash.created"));
      }
      await reload();
      setOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, editing ? t("dash.saveFailed") : t("admin.createMemeFailed")));
    } finally {
      setSaving(false);
    }
  };

  const remove = (meme: Meme) =>
    confirm({
      name: meme.title || meme.titleAr || t("admin.untitled"),
      action: async () => {
        try {
          await memesApi.delete(meme.id);
          toast.success(t("dash.deleted"));
          await reload();
        } catch (error) {
          toast.error(errorMessage(error, t("dash.saveFailed")));
        }
      },
    });

  const typeMeta = (type: MemeType) => TYPES.find((x) => x.value === type) ?? TYPES[0];

  return (
    <>
      <PageHeader title={t("admin.tabMemes")} description={t("admin.createMemeDesc")} onAdd={openCreate} addLabel={t("dash.addMeme")} />

      <TablePanel
        loading={loading}
        empty={rows.length === 0}
        toolbar={
          <Toolbar count={rows.length}>
            <SearchInput value={query} onChange={setQuery} />
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-10 w-auto min-w-[160px] rounded-xl border-2 border-ink">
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
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-10 w-auto min-w-[130px] rounded-xl border-2 border-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("dash.allTypes")}</SelectItem>
                {TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {t(type.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={languageFilter} onValueChange={setLanguageFilter}>
              <SelectTrigger aria-label={t("admin.language")} className="h-10 w-auto min-w-[130px] rounded-xl border-2 border-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">{t("admin.anyLanguage")}</SelectItem>
                <SelectItem value="all">{t("admin.allLanguages")}</SelectItem>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.code} value={l.code}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Toolbar>
        }
        head={
          <>
            <th>{t("dash.title")}</th>
            <th>{t("dash.type")}</th>
            <th>{t("dash.category")}</th>
            <th>{t("admin.language")}</th>
            <th>{t("admin.onSite")}</th>
            <th>{t("dash.likes")}</th>
            <th>{t("dash.downloads")}</th>
            <th className="w-24 !text-end">{t("dash.actions")}</th>
          </>
        }
      >
        {rows.map((meme) => {
          const category = categoryById(meme.category_id);
          const sub = subcategoryById(meme.subcategory_id);
          const type = typeMeta(meme.type);
          return (
            <tr key={meme.id} className="transition-colors hover:bg-primary/10">
              <td>
                <a href={getFileUrl(meme.url)} target="_blank" rel="noreferrer" className="flex items-center gap-3">
                  <MemeThumb meme={meme} />
                  <div className="min-w-0 max-w-[260px]">
                    <p className={cn("truncate font-bold", !meme.title && !meme.titleAr && "text-muted-foreground")}>
                      {meme.title || meme.titleAr || t("admin.untitled")}
                    </p>
                    {meme.title && meme.titleAr && meme.titleAr !== meme.title && (
                      <p className="truncate text-xs text-muted-foreground" dir="rtl">
                        {meme.titleAr}
                      </p>
                    )}
                    {!meme.showTitle && (meme.title || meme.titleAr) && (
                      <p className="text-xs font-semibold text-muted-foreground">{t("admin.titleHidden")}</p>
                    )}
                  </div>
                </a>
              </td>
              <td>
                <span className={cn("rounded-md border-2 border-ink px-2 py-0.5 text-xs font-bold", type.tone)}>{t(type.label)}</span>
              </td>
              <td>
                {category ? (
                  <div className="text-xs">
                    <p className="font-semibold">
                      {category.icon} {localized(category.name, category.nameAr)}
                    </p>
                    {sub && <p className="text-muted-foreground">↳ {localized(sub.name, sub.nameAr)}</p>}
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">{meme.category_id}</span>
                )}
              </td>
              <td>
                <LanguageBadge language={meme.language} />
              </td>
              <td>
                <VisibleSwitch
                  name={meme.title || meme.titleAr || t("admin.untitled")}
                  visible={meme.visible}
                  onSave={(visible) => memesApi.update(meme.id, { visible }).then(reload)}
                />
                <BlockedNote item={meme} parents={[category, sub]} />
              </td>
              <td>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Heart className="h-3.5 w-3.5 text-accent" /> {formatNumber(meme.likes)}
                </span>
              </td>
              <td>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Download className="h-3.5 w-3.5" /> {formatNumber(meme.downloads)}
                </span>
              </td>
              <td>
                <RowActions onEdit={() => openEdit(meme)} onDelete={() => remove(meme)} />
              </td>
            </tr>
          );
        })}
      </TablePanel>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t("dash.editMeme") : t("dash.addMeme")}
        isEdit={Boolean(editing)}
        saving={saving}
        onSubmit={save}
      >
        {editing && (
          <div className={cn("flex min-w-0 items-center gap-3 rounded-xl border-2 border-ink/15 bg-secondary/60 p-3", FULL_ROW)}>
            <MemeThumb meme={editing} className="h-16 w-16" />
            <code className="min-w-0 truncate text-xs text-muted-foreground" dir="ltr">
              {editing.url}
            </code>
          </div>
        )}

        <Field label={`${t("admin.titleEn")} ${t("admin.optional")}`} htmlFor="meme-title">
          <Input id="meme-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t("admin.titlePh")} className={inputClass} />
        </Field>
        <Field label={`${t("admin.titleAr")} ${t("admin.optional")}`} htmlFor="meme-titleAr" hint={t("admin.nameArHint")}>
          <Input id="meme-titleAr" dir="rtl" value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} className={inputClass} />
        </Field>
        <SwitchField
          id="meme-showTitle"
          className={FULL_ROW}
          label={t("admin.showTitle")}
          hint={t("admin.showTitleHint")}
          checked={form.showTitle}
          onChange={(showTitle) => setForm({ ...form, showTitle })}
        />

        <CategoryPicker
          categoryId={form.category_id}
          subcategoryId={form.subcategory_id}
          onChange={(category_id, subcategory_id) => setForm({ ...form, category_id, subcategory_id })}
        />

        <AudienceFields
          id="meme"
          value={form}
          onChange={({ language, visible }) => setForm({ ...form, language, visible })}
          parents={[categoryById(form.category_id), subcategoryById(form.subcategory_id)]}
        />

        <Field label={t("dash.type")}>
          <div className="flex flex-wrap gap-2">
            {TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                className="chip px-3 py-1.5"
                data-active={form.type === type.value}
                onClick={() => setForm({ ...form, type: type.value })}
              >
                {t(type.label)}
              </button>
            ))}
          </div>
        </Field>

        <Field label={t("dash.mediaSource")}>
          <div className="grid grid-cols-2 gap-1 rounded-xl border-2 border-ink bg-secondary p-1">
            {(["file", "url"] as const).map((source) => (
              <button
                key={source}
                type="button"
                onClick={() => setForm({ ...form, source })}
                className={cn(
                  "rounded-lg py-1.5 text-sm font-semibold transition-colors",
                  form.source === source ? "bg-ink text-background" : "hover:bg-card",
                )}
              >
                {source === "file" ? t("dash.sourceFile") : t("dash.sourceUrl")}
              </button>
            ))}
          </div>
        </Field>

        {form.source === "file" ? (
          <Field label={t("admin.uploadLabel")} htmlFor="meme-file" className={FULL_ROW} hint={editing ? t("dash.replaceFile") : undefined}>
            <Input
              id="meme-file"
              type="file"
              accept="image/*,video/*"
              className={cn(inputClass, "cursor-pointer file:me-3 file:font-semibold")}
              onChange={(e) => {
                const next = e.target.files?.[0] ?? null;
                setFile(next);
                if (next) setForm((f) => ({ ...f, type: typeFromFile(next) }));
              }}
            />
            {file && (
              <p className="text-xs text-muted-foreground">
                {t("admin.selected", { name: file.name, size: (file.size / 1024 / 1024).toFixed(2) })}
              </p>
            )}
          </Field>
        ) : (
          <>
            <Field label={t("admin.mediaUrl")} htmlFor="meme-url">
              <Input id="meme-url" dir="ltr" type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://example.com/image.jpg" className={inputClass} />
            </Field>
            <Field label={t("admin.thumbnailUrl")} htmlFor="meme-thumb">
              <Input id="meme-thumb" dir="ltr" type="url" value={form.thumbnail} onChange={(e) => setForm({ ...form, thumbnail: e.target.value })} placeholder="https://example.com/thumbnail.jpg" className={inputClass} />
            </Field>
          </>
        )}
      </FormDialog>

      {confirmDialog}
    </>
  );
};

export default MemesPage;
