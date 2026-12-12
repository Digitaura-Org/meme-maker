import { useState, useRef, useEffect, useCallback, type DragEvent, type ChangeEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Download,
  Type,
  Plus,
  Trash2,
  Move,
  RotateCcw,
  Share2,
  Upload,
  ImagePlus,
  Wand2,
  LayoutGrid,
  Layers,
  Undo2,
  Redo2,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import { track } from "@/lib/activity";
import { useI18n } from "@/i18n/I18nProvider";
import { captionPresets, dictionaries, type TranslationKey } from "@/i18n/translations";
import { cn } from "@/lib/utils";
import { templatePath } from "@/lib/seo";
import { findTemplate, memeTemplates, templateName, type MemeTemplate } from "@/lib/templates";

/**
 * Every meme is exported with its long side at this size, whatever the source picture,
 * so small templates come out sharp and captions keep the same proportions.
 */
const EXPORT_LONG_EDGE = 1200;
const BLANK_SIZE = 1200;
const HISTORY_LIMIT = 100;

interface TextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  fontFamily: string;
  strokeColor: string;
  strokeWidth: number;
}

const fontFamilies = [
  { value: "Impact", label: "Impact (Classic)" },
  { value: "Arial Black", label: "Arial Black" },
  { value: "Rubik", label: "Rubik" },
  { value: "Cairo", label: "Cairo (عربي)" },
  { value: "Comic Sans MS", label: "Comic Sans" },
  { value: "Helvetica", label: "Helvetica" },
];

const textColors: { value: string; label: TranslationKey }[] = [
  { value: "#FFFFFF", label: "color.white" },
  { value: "#000000", label: "color.black" },
  { value: "#FFD700", label: "color.yellow" },
  { value: "#FF0000", label: "color.red" },
  { value: "#00FF00", label: "color.green" },
  { value: "#0000FF", label: "color.blue" },
  { value: "#FF69B4", label: "color.pink" },
];

const templateCategories: { value: string; label: TranslationKey }[] = [
  { value: "all", label: "editor.catAll" },
  { value: "classic", label: "editor.catClassic" },
  { value: "modern", label: "editor.catModern" },
];

/** Every language's default caption, so a language switch can swap untouched defaults. */
const DEFAULT_CAPTIONS = new Set(
  Object.values(dictionaries).flatMap((d) => [d["editor.topText"], d["editor.bottomText"], d["editor.newText"]]),
);


function fitCanvasSize(width: number, height: number) {
  const scale = EXPORT_LONG_EDGE / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

const captionKey = (index: number): TranslationKey =>
  index === 0 ? "editor.topText" : index === 1 ? "editor.bottomText" : "editor.newText";

/** Caption layers for a template (its own caption spots), or classic top and bottom text. */
function defaultOverlays(lang: keyof typeof dictionaries, template?: MemeTemplate | null): TextOverlay[] {
  const spots = template?.captions.length ? template.captions : [{ x: 50, y: 10 }, { x: 50, y: 90 }];
  return spots.map((spot, i) => ({
    id: String(i + 1),
    text: dictionaries[lang][captionKey(i)],
    x: spot.x,
    y: spot.y,
    fontSize: spot.fontSize ?? 40,
    color: spot.color ?? "#FFFFFF",
    fontFamily: "Impact",
    strokeColor: "#000000",
    strokeWidth: spot.strokeWidth ?? 3,
  }));
}

/** A plain picture of one colour, for memes that start from nothing. */
function blankImage(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = BLANK_SIZE;
  canvas.height = BLANK_SIZE;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, BLANK_SIZE, BLANK_SIZE);
  }
  const img = new Image();
  img.src = canvas.toDataURL("image/png");
  return img;
}

/**
 * Undo and redo for the caption layers. Changes are saved after a short pause,
 * so one drag or one slider move is a single step.
 */
function useHistory<T>(value: T, setValue: (value: T) => void) {
  const history = useRef({ stack: [value], index: 0 });
  const restoring = useRef(false);
  const [, rerender] = useState(0);

  useEffect(() => {
    if (restoring.current) {
      restoring.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const h = history.current;
      if (h.stack[h.index] === value) return;
      h.stack = [...h.stack.slice(Math.max(0, h.index + 1 - HISTORY_LIMIT), h.index + 1), value];
      h.index = h.stack.length - 1;
      rerender((n) => n + 1);
    }, 400);
    return () => clearTimeout(timer);
  }, [value]);

  const go = (step: -1 | 1) => {
    const h = history.current;
    // A change still waiting for the pause counts as the newest step.
    if (h.stack[h.index] !== value) {
      h.stack = [...h.stack.slice(0, h.index + 1), value];
      h.index = h.stack.length - 1;
    }
    const target = h.index + step;
    if (target < 0 || target >= h.stack.length) return;
    h.index = target;
    restoring.current = true;
    setValue(h.stack[target]);
    rerender((n) => n + 1);
  };

  const h = history.current;
  const pending = h.stack[h.index] !== value;
  return {
    undo: () => go(-1),
    redo: () => go(1),
    canUndo: h.index > 0 || pending,
    canRedo: !pending && h.index < h.stack.length - 1,
  };
}

export default function MemeEditor() {
  const { t, lang } = useI18n();
  const [params, setParams] = useSearchParams();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const loadIdRef = useRef(0);
  // /generator?template=drake opens that template, so a template can be linked and shared.
  const [selectedTemplate, setSelectedTemplate] = useState<MemeTemplate | null>(
    () => findTemplate(params.get("template")) ?? memeTemplates[0],
  );
  const [customImageName, setCustomImageName] = useState<string | null>(null);
  const [blankColor, setBlankColor] = useState<string | null>(null);
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>(() => defaultOverlays(lang, selectedTemplate));
  const history = useHistory(textOverlays, setTextOverlays);
  const [selectedOverlay, setSelectedOverlay] = useState<string>("1");
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isFileDragOver, setIsFileDragOver] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [templateCategory, setTemplateCategory] = useState<string>("all");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  // Swap untouched default captions into the newly chosen language.
  useEffect(() => {
    setTextOverlays((overlays) =>
      overlays.map((o) => {
        if (!DEFAULT_CAPTIONS.has(o.text)) return o;
        const index = Number(o.id) - 1;
        return { ...o, text: dictionaries[lang][Number.isInteger(index) && index < 50 ? captionKey(index) : "editor.newText"] };
      }),
    );
  }, [lang]);

  // Load image when template changes (skip while a custom upload is active)
  useEffect(() => {
    if (!selectedTemplate || customImageName) return;
    let cancelled = false;
    // The local copy first; the original host if the copy is missing.
    const urls = [...new Set([selectedTemplate.image, selectedTemplate.source])];

    const tryUrl = (index: number) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!cancelled) setLoadedImage(img);
      };
      img.onerror = () => {
        if (cancelled) return;
        if (index + 1 < urls.length) tryUrl(index + 1);
        else toast.error(t("editor.templateLoadFailed"));
      };
      img.src = urls[index];
    };
    tryUrl(0);

    return () => {
      cancelled = true;
    };
  }, [selectedTemplate, customImageName]);

  // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, except while typing (the text box has its own undo).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable=true]")) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) history.undo();
      else if ((key === "z" && event.shiftKey) || key === "y") history.redo();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImage) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = fitCanvasSize(
      loadedImage.naturalWidth || loadedImage.width,
      loadedImage.naturalHeight || loadedImage.height,
    );
    canvas.width = size.width;
    canvas.height = size.height;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(loadedImage, 0, 0, canvas.width, canvas.height);

    const scale = canvas.width / 600;
    textOverlays.forEach((overlay) => {
      const x = (overlay.x / 100) * canvas.width;
      const y = (overlay.y / 100) * canvas.height;
      const fontSize = Math.max(12, Math.round(overlay.fontSize * Math.max(0.75, scale)));

      ctx.font = `bold ${fontSize}px ${overlay.fontFamily}, Impact, Cairo, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.miterLimit = 2;

      const lines = overlay.text.split("\n");
      const lineHeight = fontSize * 1.15;
      const startY = y - ((lines.length - 1) * lineHeight) / 2;

      lines.forEach((line, index) => {
        const drawY = startY + index * lineHeight;
        const label = line;
        if (overlay.strokeWidth > 0) {
          ctx.strokeStyle = overlay.strokeColor;
          ctx.lineWidth = Math.max(1, overlay.strokeWidth * Math.max(0.75, scale));
          ctx.strokeText(label, x, drawY);
        }
        ctx.fillStyle = overlay.color;
        ctx.fillText(label, x, drawY);
      });
    });
  }, [loadedImage, textOverlays]);

  const loadCustomFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error(t("editor.chooseImage"));
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    // Only the newest file may report back, so a slow or repeated load can't show a stale error.
    const loadId = ++loadIdRef.current;
    const img = new Image();
    img.onload = () => {
      if (loadId !== loadIdRef.current) return;
      setLoadedImage(img);
      setCustomImageName(file.name);
      setBlankColor(null);
      track("open_photo"); // only that it happened: the photo and its name stay private
      setSelectedTemplate(null);
      setTemplateParam(null);
      toast.success(t("editor.imageLoaded"));
    };
    img.onerror = (event) => {
      if (loadId !== loadIdRef.current) return;
      console.error("Could not open image", file.type, event);
      URL.revokeObjectURL(url);
      if (objectUrlRef.current === url) objectUrlRef.current = null;
      toast.error(t("editor.imageOpenFailed"));
    };
    img.src = url;
  };

  const setTemplateParam = useCallback(
    (id: string | null) => {
      const next = new URLSearchParams(window.location.search);
      if (id) next.set("template", id);
      else next.delete("template");
      setParams(next, { replace: true, preventScrollReset: true });
    },
    [setParams],
  );

  /** Lays the captions out for a new picture, keeping any text the visitor already wrote. */
  const relayout = (template: MemeTemplate | null) => {
    setTextOverlays((current) => {
      const fresh = defaultOverlays(lang, template);
      const written = current.filter((o) => !DEFAULT_CAPTIONS.has(o.text));
      if (written.length === 0) return fresh;
      const merged = fresh.map((o, i) => (current[i] && !DEFAULT_CAPTIONS.has(current[i].text) ? { ...o, text: current[i].text } : o));
      const extra = current.slice(fresh.length).filter((o) => !DEFAULT_CAPTIONS.has(o.text));
      return [...merged, ...extra.map((o, i) => ({ ...o, id: String(fresh.length + i + 1) }))];
    });
    setSelectedOverlay("1");
  };

  const startBlank = (color: string) => {
    loadIdRef.current++;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    const img = blankImage(color);
    img.onload = () => setLoadedImage(img);
    setBlankColor(color);
    setCustomImageName(t("editor.blank"));
    if (selectedTemplate) relayout(null);
    setSelectedTemplate(null);
    setTemplateParam(null);
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) loadCustomFile(file);
    event.target.value = "";
  };

  const onDropFile = (event: DragEvent) => {
    event.preventDefault();
    setIsFileDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) loadCustomFile(file);
  };

  const selectTemplate = (template: MemeTemplate) => {
    loadIdRef.current++;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setCustomImageName(null);
    setBlankColor(null);
    setSelectedTemplate(template);
    setTemplateParam(template.id);
    relayout(template);
    track("use_template", template.id);
  };

  const handleAddText = () => {
    const newId = String(Math.max(0, ...textOverlays.map((o) => Number(o.id) || 0)) + 1);
    setTextOverlays((overlays) => [
      ...overlays,
      {
        id: newId,
        text: t("editor.newText"),
        x: 50,
        y: 50,
        fontSize: 32,
        color: "#FFFFFF",
        fontFamily: "Impact",
        strokeColor: "#000000",
        strokeWidth: 3,
      },
    ]);
    setSelectedOverlay(newId);
    toast.success(t("editor.layerAdded"));
  };

  const handleRemoveText = (id: string) => {
    if (textOverlays.length <= 1) {
      toast.error(t("editor.needOneLayer"));
      return;
    }
    const remaining = textOverlays.filter((o) => o.id !== id);
    setTextOverlays(remaining);
    if (selectedOverlay === id) setSelectedOverlay(remaining[0].id);
    toast.success(t("editor.layerRemoved"));
  };

  const updateOverlay = (id: string, updates: Partial<TextOverlay>) => {
    setTextOverlays((overlays) => overlays.map((o) => (o.id === id ? { ...o, ...updates } : o)));
  };

  const exportPngBlob = () =>
    new Promise<Blob>((resolve, reject) => {
      const canvas = canvasRef.current;
      if (!canvas || !loadedImage) {
        reject(new Error(t("editor.needImageFirst")));
        return;
      }
      try {
        canvas.toDataURL();
      } catch {
        reject(new Error(customImageName ? t("editor.exportFailed") : t("editor.exportCors")));
        return;
      }
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(
            new Error(customImageName ? t("editor.exportFailed") : t("editor.exportCors")),
          );
          return;
        }
        resolve(blob);
      }, "image/png");
    });

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await exportPngBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const base = blankColor ? "meme" : customImageName?.replace(/\.[^.]+$/, "") || selectedTemplate?.id || "meme";
      link.download = `${base.replace(/[^\w\-]+/g, "-").toLowerCase()}-${Date.now()}.png`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      track("create_meme", selectedTemplate?.id);
      toast.success(t("editor.downloaded"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.downloadFailed"));
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    try {
      const blob = await exportPngBlob();
      const file = new File([blob], "meme.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: t("editor.shareTitle") });
        track("create_meme", selectedTemplate?.id);
        return;
      }
      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        track("create_meme", selectedTemplate?.id);
        toast.success(t("editor.copied"));
        return;
      }
      await handleDownload();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error(error instanceof Error ? error.message : t("editor.shareUnsupported"));
    }
  };

  const handleReset = () => {
    setTextOverlays(defaultOverlays(lang, selectedTemplate));
    setSelectedOverlay("1");
    toast.success(t("editor.captionsReset"));
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = ((e.clientX - rect.left) * scaleX / canvas.width) * 100;
    const y = ((e.clientY - rect.top) * scaleY / canvas.height) * 100;

    // Find clicked text
    const overlay = textOverlays.find((t) => {
      const textX = t.x;
      const textY = t.y;
      return Math.abs(x - textX) < 15 && Math.abs(y - textY) < 10;
    });

    if (overlay) {
      setSelectedOverlay(overlay.id);
      setIsDragging(true);
      setDragOffset({ x: x - overlay.x, y: y - overlay.y });
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = ((e.clientX - rect.left) * scaleX / canvas.width) * 100;
    const y = ((e.clientY - rect.top) * scaleY / canvas.height) * 100;

    updateOverlay(selectedOverlay, {
      x: Math.max(0, Math.min(100, x - dragOffset.x)),
      y: Math.max(0, Math.min(100, y - dragOffset.y)),
    });
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(false);
  };

  const currentOverlay = textOverlays.find((t) => t.id === selectedOverlay);
  const presets = captionPresets[lang];

  const panel = "brut p-5";
  const panelTitle = "mb-4 flex items-center gap-2 text-lg font-extrabold";

  return (
    <section className="container mx-auto px-4 py-10 md:py-14">
      <div className="mb-10 max-w-2xl">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-accent px-3 py-1 text-sm font-bold text-white shadow-brut-sm">
          <Wand2 className="h-4 w-4" />
          {t("editor.badge")}
        </span>
        <h1 className="mb-3 text-4xl font-extrabold tracking-tight md:text-6xl">{t("editor.title")}</h1>
        <p className="text-lg text-muted-foreground">{t("editor.subtitle")}</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Source + layers */}
        <div className="space-y-6">
          <div className={panel}>
            <h2 className={panelTitle}>
              <Upload className="h-5 w-5 text-accent" />
              {t("editor.yourImage")}
            </h2>
            <p className="mb-3 text-sm text-muted-foreground">{t("editor.yourImageHint")}</p>
            <Button type="button" variant="gold" className="w-full" onClick={() => fileInputRef.current?.click()}>
              <ImagePlus />
              {customImageName ? t("editor.replace") : t("editor.upload")}
            </Button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
            {customImageName && !blankColor && (
              <p className="mt-2 truncate text-xs text-muted-foreground">{t("editor.using", { name: customImageName })}</p>
            )}

            <div className="mt-3 flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => startBlank(blankColor ?? "#FFFFFF")}
                aria-pressed={Boolean(blankColor)}
              >
                <Square />
                {t("editor.blank")}
              </Button>
              <input
                type="color"
                value={blankColor ?? "#FFFFFF"}
                onChange={(e) => startBlank(e.target.value)}
                aria-label={t("editor.blankHint")}
                title={t("editor.blankHint")}
                className="h-11 w-11 shrink-0 cursor-pointer rounded-xl border-2 border-ink bg-card p-1"
              />
            </div>

            <div className="mt-5 border-t-2 border-dashed border-ink/20 pt-5">
              <h3 className="mb-3 flex items-center gap-2 font-extrabold">
                <LayoutGrid className="h-4 w-4 text-accent" />
                {t("editor.orTemplate")}
              </h3>
              <div className="mb-3 flex flex-wrap gap-2">
                {templateCategories.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setTemplateCategory(cat.value)}
                    className="chip px-3 py-1 text-xs"
                    data-active={templateCategory === cat.value}
                  >
                    {t(cat.label)}
                  </button>
                ))}
              </div>
              <div className="grid max-h-[300px] grid-cols-2 gap-3 overflow-y-auto p-1 pe-2 scrollbar-thin">
                {memeTemplates
                  .filter((tpl) => templateCategory === "all" || tpl.category === templateCategory)
                  .map((template) => {
                    const active = !customImageName && selectedTemplate?.id === template.id;
                    return (
                      <button
                        key={template.id}
                        onClick={() => selectTemplate(template)}
                        className={cn(
                          "relative overflow-hidden rounded-xl border-2 transition-all",
                          active ? "border-ink shadow-brut ring-2 ring-primary ring-offset-2" : "border-ink/20 hover:border-ink",
                        )}
                      >
                        <img
                          src={template.image}
                          alt={templateName(template, lang)}
                          loading="lazy"
                          className="h-24 w-full object-cover"
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (img.src !== template.source) img.src = template.source;
                          }}
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2">
                          <p className="truncate text-start text-xs font-semibold text-white">{templateName(template, lang)}</p>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          <div className={panel}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold">
                <Layers className="h-5 w-5 text-accent" />
                {t("editor.layers")}
              </h2>
              <Button size="sm" variant="gold" onClick={handleAddText}>
                <Plus />
                {t("editor.add")}
              </Button>
            </div>
            <div className="space-y-2">
              {textOverlays.map((overlay) => (
                <div
                  key={overlay.id}
                  onClick={() => setSelectedOverlay(overlay.id)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 p-3 transition-all",
                    selectedOverlay === overlay.id ? "border-ink bg-primary" : "border-transparent bg-secondary hover:border-ink/30",
                  )}
                >
                  {/* Each layer is edited right here, so the text box is never off-screen. */}
                  <input
                    value={overlay.text}
                    onChange={(e) => updateOverlay(overlay.id, { text: e.target.value })}
                    onFocus={() => setSelectedOverlay(overlay.id)}
                    placeholder={t("editor.textPlaceholder")}
                    aria-label={t("editor.textContent")}
                    dir="auto"
                    className="min-w-0 flex-1 rounded-md border-0 bg-transparent px-1 py-0.5 text-sm font-semibold outline-none placeholder:text-muted-foreground focus:bg-card focus:ring-2 focus:ring-ink"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveText(overlay.id);
                    }}
                    className="rounded-md p-1 transition-colors hover:bg-destructive hover:text-white"
                    aria-label={t("editor.removeLayer")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Preview: first on phones, so a picked template is visible straight away */}
        <div className="order-first lg:sticky lg:top-24 lg:order-none">
          <div className={panel}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold">{t("editor.preview")}</h2>
              <div className="flex items-center gap-1">
                <span className="me-2 hidden items-center gap-1.5 text-xs font-medium text-muted-foreground sm:flex">
                  <Move className="h-3.5 w-3.5" />
                  {t("editor.dragHint")}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  onClick={history.undo}
                  disabled={!history.canUndo}
                  aria-label={t("editor.undo")}
                  title={`${t("editor.undo")} (Ctrl+Z)`}
                >
                  <Undo2 className="rtl:-scale-x-100" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9"
                  onClick={history.redo}
                  disabled={!history.canRedo}
                  aria-label={t("editor.redo")}
                  title={`${t("editor.redo")} (Ctrl+Shift+Z)`}
                >
                  <Redo2 className="rtl:-scale-x-100" />
                </Button>
              </div>
            </div>
            <div
              className={cn(
                "relative min-h-[260px] overflow-hidden rounded-xl border-2 border-ink bg-secondary",
                isFileDragOver && "ring-4 ring-accent",
              )}
              onDragOver={(event) => {
                event.preventDefault();
                setIsFileDragOver(true);
              }}
              onDragLeave={() => setIsFileDragOver(false)}
              onDrop={onDropFile}
            >
              <canvas
                ref={canvasRef}
                className={cn("h-auto w-full cursor-move", !loadedImage && "hidden")}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
              />
              {!loadedImage && (
                <button
                  type="button"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus className="h-9 w-9 text-accent" />
                  <span className="font-bold">{t("editor.dropHere")}</span>
                  <span className="text-sm text-muted-foreground">{t("editor.orClick")}</span>
                </button>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                variant="gold"
                size="lg"
                className="flex-1"
                onClick={() => void handleDownload()}
                disabled={!loadedImage || downloading}
              >
                <Download />
                {downloading ? t("editor.saving") : t("editor.download")}
              </Button>
              <Button
                variant="pink"
                size="lg"
                className="flex-1"
                onClick={() => void handleShare()}
                disabled={!loadedImage || downloading}
              >
                <Share2 />
                {t("editor.share")}
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-11 w-11"
                onClick={handleReset}
                disabled={!loadedImage}
                aria-label={t("editor.reset")}
                title={t("editor.reset")}
              >
                <RotateCcw />
              </Button>
            </div>
            {selectedTemplate && !customImageName && (
              <Link
                to={templatePath(selectedTemplate.id)}
                className="mt-3 inline-block text-sm font-semibold text-muted-foreground underline hover:text-foreground"
              >
                {t("editor.templateLink")}: {templateName(selectedTemplate, lang)}
              </Link>
            )}
          </div>
        </div>

        {/* Text editor */}
        {currentOverlay && (
          <div className={cn(panel, "space-y-5")}>
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <Type className="h-5 w-5 text-accent" />
              {t("editor.editText")}
            </h2>

            <div className="space-y-2">
              <label className="field-label" htmlFor="overlay-text">{t("editor.textContent")}</label>
              <Input
                id="overlay-text"
                value={currentOverlay.text}
                onChange={(e) => updateOverlay(selectedOverlay, { text: e.target.value })}
                placeholder={t("editor.textPlaceholder")}
                className="border-2 border-ink bg-card"
              />
            </div>

            <div className="space-y-2">
              <span className="field-label">{t("editor.font")}</span>
              <Select value={currentOverlay.fontFamily} onValueChange={(value) => updateOverlay(selectedOverlay, { fontFamily: value })}>
                <SelectTrigger className="border-2 border-ink bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {fontFamilies.map((font) => (
                    <SelectItem key={font.value} value={font.value}>
                      <span style={{ fontFamily: font.value }}>{font.label}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <span className="field-label">{t("editor.fontSize", { value: currentOverlay.fontSize })}</span>
              <Slider
                value={[currentOverlay.fontSize]}
                onValueChange={([value]) => updateOverlay(selectedOverlay, { fontSize: value })}
                min={16}
                max={80}
                step={2}
                className="py-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {(["color", "strokeColor"] as const).map((field) => (
                <div key={field} className="space-y-2">
                  <span className="field-label">{field === "color" ? t("editor.textColor") : t("editor.strokeColor")}</span>
                  <Select value={currentOverlay[field]} onValueChange={(value) => updateOverlay(selectedOverlay, { [field]: value })}>
                    <SelectTrigger className="border-2 border-ink bg-card">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {textColors.map((color) => (
                        <SelectItem key={color.value} value={color.value}>
                          <div className="flex items-center gap-2">
                            <div className="h-4 w-4 rounded-full border border-ink" style={{ backgroundColor: color.value }} />
                            {t(color.label)}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <span className="field-label">{t("editor.strokeWidth", { value: currentOverlay.strokeWidth })}</span>
              <Slider
                value={[currentOverlay.strokeWidth]}
                onValueChange={([value]) => updateOverlay(selectedOverlay, { strokeWidth: value })}
                min={0}
                max={10}
                step={1}
                className="py-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="field-label">{t("editor.xPos", { value: currentOverlay.x.toFixed(0) })}</span>
                {/* Position maps to the image, so keep it left-to-right in every language. */}
                <Slider
                  dir="ltr"
                  value={[currentOverlay.x]}
                  onValueChange={([value]) => updateOverlay(selectedOverlay, { x: value })}
                  min={0}
                  max={100}
                  step={1}
                  className="py-2"
                />
              </div>
              <div className="space-y-2">
                <span className="field-label">{t("editor.yPos", { value: currentOverlay.y.toFixed(0) })}</span>
                <Slider
                  value={[currentOverlay.y]}
                  onValueChange={([value]) => updateOverlay(selectedOverlay, { y: value })}
                  min={0}
                  max={100}
                  step={1}
                  className="py-2"
                />
              </div>
            </div>
            <div className="space-y-3">
              <span className="field-label">{t("editor.quickCaptions")}</span>
              <div className="space-y-3">
                {presets.map((group) => (
                  <div key={group.category}>
                    <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">{group.category}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.phrases.map((phrase) => (
                        <button
                          key={phrase}
                          onClick={() => updateOverlay(selectedOverlay, { text: phrase })}
                          className="rounded-lg border-2 border-ink/15 bg-secondary px-2 py-1 text-xs font-medium transition-all hover:border-ink hover:bg-primary"
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
