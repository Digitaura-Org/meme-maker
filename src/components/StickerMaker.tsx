import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  MessageCircle,
  Music,
  Play,
  RotateCcw,
  Sticker,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { track } from "@/lib/activity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  STICKER_MAX_BYTES,
  STICKER_SIZE,
  drawSticker,
  exportGalleryPng,
  exportWhatsAppWebp,
  formatBytes,
  type StickerDrawOptions,
} from "@/lib/stickerCanvas";
import { clampClip, recordStickerClip } from "@/lib/stickerClip";
import { useI18n } from "@/i18n/I18nProvider";

interface SavedFile {
  blob: Blob;
  filename: string;
  label: string;
  mimeType: string;
}

const checkerboard: CSSProperties = {
  backgroundColor: "#16161d",
  backgroundImage:
    "linear-gradient(45deg, #2a2a34 25%, transparent 25%), linear-gradient(-45deg, #2a2a34 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #2a2a34 75%), linear-gradient(-45deg, transparent 75%, #2a2a34 75%)",
  backgroundSize: "20px 20px",
  backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0",
};

function formatTime(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function saveFile(file: SavedFile) {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function toShareFile(file: SavedFile) {
  return new File([file.blob], file.filename, {
    type: file.mimeType || file.blob.type || "image/png",
  });
}

async function shareFile(file: SavedFile, title: string, text: string) {
  const payload = toShareFile(file);
  if (!navigator.canShare?.({ files: [payload] })) {
    saveFile(file);
    return "saved" as const;
  }
  try {
    await navigator.share({
      files: [payload],
      title,
      text,
    });
    return "shared" as const;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled" as const;
    saveFile(file);
    return "saved" as const;
  }
}

async function copyImageToClipboard(blob: Blob) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("clipboard-unsupported");
  }
  const type = blob.type && blob.type !== "application/octet-stream" ? blob.type : "image/png";
  const pngBlob = type === "image/png" ? blob : new Blob([blob], { type: "image/png" });
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        "image/png": pngBlob,
      }),
    ]);
  } catch {
    // Safari often wants a Promise-wrapped blob.
    await navigator.clipboard.write([
      new ClipboardItem({
        "image/png": Promise.resolve(pngBlob),
      }),
    ]);
  }
}

function openWhatsAppWeb() {
  window.open("https://web.whatsapp.com/", "_blank", "noopener,noreferrer");
}

function isPhoneLike() {
  if (typeof navigator === "undefined") return false;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) return true;
  return navigator.maxTouchPoints > 1 && window.matchMedia("(pointer: coarse)").matches;
}

function pasteShortcut() {
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent) ? "Cmd+V" : "Ctrl+V";
}

const StickerMaker = () => {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const drawRef = useRef<() => void>(() => {});
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState("");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [padding, setPadding] = useState(24);
  const [outline, setOutline] = useState(8);
  const [shape, setShape] = useState<"square" | "circle">("square");
  const [caption, setCaption] = useState("");
  const [captionSize, setCaptionSize] = useState(42);
  const [knockoutLight, setKnockoutLight] = useState(true);
  const [showAudioTools, setShowAudioTools] = useState(false);

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState("");
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const [clipStart, setClipStart] = useState(0);
  const [clipLength, setClipLength] = useState(8);

  const [exporting, setExporting] = useState<"png" | "webp" | "video" | null>(null);
  const [recordProgress, setRecordProgress] = useState(0);
  const [galleryFile, setGalleryFile] = useState<SavedFile | null>(null);
  const [webpFile, setWebpFile] = useState<SavedFile | null>(null);
  const [clipFile, setClipFile] = useState<SavedFile | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [canCopyImage, setCanCopyImage] = useState(false);
  const [onPhone, setOnPhone] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [desktopReady, setDesktopReady] = useState(false);

  const options = (): StickerDrawOptions | null => {
    if (!image) return null;
    return {
      image,
      imageWidth: image.naturalWidth || image.width,
      imageHeight: image.naturalHeight || image.height,
      zoom,
      panX: pan.x,
      panY: pan.y,
      padding,
      outline,
      shape,
      caption,
      captionSize,
      background: null,
      knockoutLight,
    };
  };

  const paint = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const next = options();
    if (!canvas || !ctx || !next) return null;
    drawSticker(ctx, next);
    return canvas;
  };

  drawRef.current = () => {
    paint();
  };

  useEffect(() => {
    const canvas = paint();
    if (!canvas) {
      setPreviewUrl(null);
      return;
    }
    setPreviewUrl(canvas.toDataURL("image/png"));
  }, [image, zoom, pan, padding, outline, shape, caption, captionSize, knockoutLight]);

  useEffect(() => {
    document.fonts?.ready.then(() => drawRef.current()).catch(() => undefined);
    setOnPhone(isPhoneLike());
    setCanCopyImage(Boolean(navigator.clipboard?.write && typeof ClipboardItem !== "undefined"));
    try {
      const probe = new File([new Blob(["a"], { type: "image/png" })], "a.png", { type: "image/png" });
      setCanShareFiles(Boolean(navigator.canShare?.({ files: [probe] })));
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const stopAtEnd = () => {
      if (audio.currentTime >= clipStart + clipLength - 0.05) audio.pause();
    };
    audio.addEventListener("timeupdate", stopAtEnd);
    return () => audio.removeEventListener("timeupdate", stopAtEnd);
  }, [audioUrl, clipStart, clipLength]);

  const imageLoadId = useRef(0);
  const imageUrlRef = useRef<string | null>(null);

  // The picture's blob URL stays alive while it is on screen: revoking it straight after
  // loading let the browser fail to read the picture again later, which showed
  // "That image could not be opened" for a photo that had opened.
  useEffect(() => () => {
    if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
  }, []);

  const loadImage = async (file: File) => {
    // Some pickers send photos without a type; let the browser try to read them anyway.
    if (file.type && !file.type.startsWith("image/")) {
      toast.error(t("sticker.chooseImage"));
      return;
    }
    // Only the newest file may report back, so a repeated or slow earlier load can't override it.
    const loadId = ++imageLoadId.current;
    const url = URL.createObjectURL(file);
    let next: HTMLImageElement | null = new Image();
    try {
      const img = next;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = url;
      });
      // Decode now so the first paint has the pixels; some browsers reject this for big
      // pictures that still draw fine, so a failure here is not an error.
      await img.decode().catch(() => undefined);
    } catch (error) {
      next = null;
      console.error("Could not open image", file.type, file.size, error);
    }
    if (loadId !== imageLoadId.current) {
      URL.revokeObjectURL(url);
      return;
    }
    if (!next) {
      URL.revokeObjectURL(url);
      toast.error(t("sticker.imageFailed"));
      return;
    }
    if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
    imageUrlRef.current = url;
    setImage(next);
    setImageName(file.name);
    track("open_photo"); // only that it happened: the photo and its name stay private
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setGalleryFile(null);
    setWebpFile(null);
    setClipFile(null);
  };

  const loadAudio = async (file: File) => {
    const url = URL.createObjectURL(file);
    try {
      const copied = (await file.arrayBuffer()).slice(0);
      const ctx = new AudioContext();
      const buffer = await ctx.decodeAudioData(copied);
      await ctx.close();
      setAudioUrl(url);
      setAudioBuffer(buffer);
      setAudioName(file.name);
      setAudioDuration(buffer.duration);
      setClipStart(0);
      setClipLength(Math.min(8, buffer.duration));
      setClipFile(null);
      setShowAudioTools(true);
    } catch {
      URL.revokeObjectURL(url);
      toast.error(t("sticker.audioFailed"));
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    if (file.type.startsWith("audio/")) void loadAudio(file);
    else void loadImage(file);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!image) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const startY = event.clientY;
    const origin = pan;

    const move = (moveEvent: PointerEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      const scale = rect ? STICKER_SIZE / rect.width : 1;
      setPan({
        x: origin.x + (moveEvent.clientX - startX) * scale,
        y: origin.y + (moveEvent.clientY - startY) * scale,
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const buildPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) throw new Error(t("sticker.addImageFirst"));
    drawRef.current();
    const result = await exportGalleryPng(canvas);
    const saved: SavedFile = {
      blob: result.blob,
      filename: result.filename,
      mimeType: result.mimeType,
      label: formatBytes(result.blob.size),
    };
    setGalleryFile(saved);
    return saved;
  };

  const openAsRealSticker = async (saved: SavedFile) => {
    track("create_sticker", "PNG");
    saveFile(saved);
    openWhatsAppWeb();
    setDesktopReady(true);
    toast.success(t("sticker.toastWebOpened"), { duration: 10000 });
  };

  const sendAsPhoto = async (saved: SavedFile) => {
    if (onPhone && canShareFiles) {
      const result = await shareFile(saved, t("sticker.shareTitle"), t("sticker.shareText"));
      if (result === "shared") {
        track("create_sticker", "PNG");
        toast.message(t("sticker.toastPhotoNotSticker"));
      }
      return;
    }

    track("create_sticker", "PNG");
    let copied = false;
    if (canCopyImage) {
      try {
        await copyImageToClipboard(saved.blob);
        copied = true;
      } catch {
        copied = false;
      }
    }
    openWhatsAppWeb();
    if (copied) {
      toast.message(t("sticker.toastCopiedPhoto", { shortcut: pasteShortcut() }), { duration: 8000 });
    } else {
      saveFile(saved);
      toast.message(t("sticker.toastPngDownloaded"), { duration: 8000 });
    }
  };

  const sendToWhatsAppChat = async () => {
    setExporting("png");
    try {
      const saved = await buildPng();
      if (onPhone && canShareFiles) {
        // Phone share cannot create tray stickers; still get the file onto the device,
        // then user must use Stickers → Create / New sticker.
        const result = await shareFile(saved, t("sticker.shareTitle"), t("sticker.shareText"));
        setDesktopReady(true);
        if (result === "shared") {
          track("create_sticker", "PNG");
          toast.success(t("sticker.toastSavePhotos"), { duration: 10000 });
        } else if (result === "saved") {
          await openAsRealSticker(saved);
        }
        return;
      }
      await openAsRealSticker(saved);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("sticker.prepareFailed"));
    } finally {
      setExporting(null);
    }
  };

  const sendPhotoFallback = async () => {
    setExporting("png");
    try {
      const saved = await buildPng();
      await sendAsPhoto(saved);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("sticker.prepareImageFailed"));
    } finally {
      setExporting(null);
    }
  };

  const downloadWebp = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) {
      toast.error(t("sticker.addImageFirst"));
      return;
    }
    setExporting("webp");
    try {
      drawRef.current();
      const result = await exportWhatsAppWebp(canvas);
      const saved: SavedFile = {
        blob: result.blob,
        filename: result.filename,
        mimeType: result.mimeType,
        label: formatBytes(result.blob.size),
      };
      setWebpFile(saved);
      saveFile(saved);
      track("create_sticker", "WebP");
      if (result.format === "webp" && result.withinLimit) {
        toast.success(t("sticker.webpReady", { size: saved.label }));
      } else if (result.format === "webp") {
        toast.error(t("sticker.webpTooBig", { size: saved.label }));
      } else {
        toast.message(t("sticker.webpUnsupported"));
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("sticker.webpFailed"));
    } finally {
      setExporting(null);
    }
  };

  const previewAudio = async () => {
    const audio = audioRef.current;
    if (!audio || !audioBuffer) return;
    const clip = clampClip(audioBuffer.duration, clipStart, clipLength);
    audio.currentTime = clip.offset;
    try {
      await audio.play();
    } catch {
      toast.error(t("sticker.playAgain"));
    }
  };

  const downloadClip = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) {
      toast.error(t("sticker.addImageFirst"));
      return;
    }
    if (!audioBuffer) {
      toast.error(t("sticker.addAudioFirst"));
      return;
    }
    setExporting("video");
    setRecordProgress(0);
    try {
      const result = await recordStickerClip(
        canvas,
        () => drawRef.current(),
        audioBuffer,
        clipStart,
        clipLength,
        setRecordProgress,
      );
      const saved: SavedFile = {
        blob: result.blob,
        filename: result.filename,
        mimeType: result.mimeType,
        label: `${formatBytes(result.blob.size)} · ${result.filename.endsWith(".mp4") ? "MP4" : "WebM"}`,
      };
      setClipFile(saved);
      saveFile(saved);
      track("create_sticker", "Video");
      toast.success(t("sticker.videoNote"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("sticker.videoFailed"));
    } finally {
      setExporting(null);
    }
  };

  const clip = audioBuffer ? clampClip(audioBuffer.duration, clipStart, clipLength) : null;
  const maxClip = audioBuffer ? Math.min(30, Math.max(0.4, audioBuffer.duration - clipStart)) : 30;

  const steps = onPhone
    ? [t("sticker.phoneStep1"), t("sticker.phoneStep2"), t("sticker.phoneStep3")]
    : [t("sticker.webStep1"), t("sticker.webStep2"), t("sticker.webStep3")];

  return (
    <section className="container mx-auto px-4 py-10 md:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          <div>
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-mint px-3 py-1 text-sm font-bold shadow-brut-sm">
              <Sticker className="h-4 w-4" />
              {t("sticker.badge")}
            </span>
            <h1 className="mb-3 text-4xl font-extrabold tracking-tight md:text-6xl">{t("sticker.title")}</h1>
            <p className="text-base text-muted-foreground md:text-lg">
              <span className="font-semibold text-foreground">{t("sticker.intro1")}</span> {t("sticker.intro2")}
            </p>
          </div>

          <div className="brut bg-primary/40 p-5">
            <h2 className="mb-3 font-extrabold">{onPhone ? t("sticker.stepsPhoneTitle") : t("sticker.stepsWebTitle")}</h2>
            <ol className="space-y-2.5">
              {steps.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-card text-xs font-extrabold">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,440px)_1fr]">
          <div className="brut p-4 md:p-5 lg:sticky lg:top-24">
            <div
              className="relative mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-xl border-2 border-ink"
              style={checkerboard}
              onDragOver={(event) => event.preventDefault()}
              onDrop={onDrop}
            >
              <canvas
                ref={canvasRef}
                width={STICKER_SIZE}
                height={STICKER_SIZE}
                onPointerDown={onPointerDown}
                className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
              />
              {!image && (
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/70 px-8 text-center"
                >
                  <ImagePlus className="h-9 w-9 text-accent" />
                  <span className="font-bold">{t("sticker.dropUpload")}</span>
                  <span className="text-sm text-muted-foreground">{t("sticker.dragHint")}</span>
                </button>
              )}
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              <span dir="auto">{imageName || t("sticker.noImage")}</span> · {t("sticker.meta")}
            </p>
            <div className="mt-4 rounded-xl border-2 border-ink bg-[#0b141a] p-3">
              <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-[#1f2c34]">
                {previewUrl ? (
                  <img alt={t("sticker.previewAlt")} className="max-h-full max-w-full object-contain" src={previewUrl} />
                ) : (
                  <Sticker className="h-6 w-6 text-white/40" />
                )}
              </div>
              <p className="mt-2 text-center text-[11px] text-white/60">{t("sticker.previewChat")}</p>
            </div>
          </div>

          <div className="brut space-y-6 p-5 md:p-6">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="gold" onClick={() => imageInputRef.current?.click()}>
                <ImagePlus />
                {image ? t("sticker.replace") : t("sticker.upload")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                disabled={!image}
              >
                <RotateCcw />
                {t("sticker.resetFrame")}
              </Button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void loadImage(file);
                  event.target.value = "";
                }}
              />
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void loadAudio(file);
                  event.target.value = "";
                }}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("sticker.zoom")} value={`${zoom.toFixed(2)}×`}>
                <Slider min={0.4} max={3} step={0.01} value={[zoom]} onValueChange={([value]) => setZoom(value)} />
              </Field>
              <Field label={t("sticker.padding")} value={`${padding}px`}>
                <Slider min={0} max={120} step={1} value={[padding]} onValueChange={([value]) => setPadding(value)} />
              </Field>
              <Field label={t("sticker.outline")} value={`${outline}px`}>
                <Slider min={0} max={36} step={1} value={[outline]} onValueChange={([value]) => setOutline(value)} />
              </Field>
              <Field label={t("sticker.captionSize")} value={`${captionSize}px`}>
                <Slider min={24} max={84} step={1} value={[captionSize]} onValueChange={([value]) => setCaptionSize(value)} />
              </Field>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sticker-caption" className="font-semibold">{t("sticker.caption")}</Label>
              <Input
                id="sticker-caption"
                value={caption}
                maxLength={80}
                dir="auto"
                placeholder={t("sticker.captionPlaceholder")}
                onChange={(event) => setCaption(event.target.value)}
                className="border-2 border-ink"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className="chip px-3 py-1.5" data-active={shape === "square"} onClick={() => setShape("square")}>
                {t("sticker.freeCutout")}
              </button>
              <button type="button" className="chip px-3 py-1.5" data-active={shape === "circle"} onClick={() => setShape("circle")}>
                {t("sticker.circle")}
              </button>
              <button
                type="button"
                className="chip px-3 py-1.5"
                data-active={knockoutLight}
                aria-pressed={knockoutLight}
                onClick={() => setKnockoutLight((value) => !value)}
              >
                {t("sticker.removeLight")}
              </button>
            </div>

            <div className="flex flex-col gap-3 border-t-2 border-dashed border-ink/20 pt-6">
              <Button
                type="button"
                variant="gold"
                size="xl"
                className="w-full sm:w-auto sm:self-start"
                disabled={!image || exporting !== null}
                onClick={() => void sendToWhatsAppChat()}
              >
                {exporting === "png" ? <Loader2 className="animate-spin" /> : <Sticker />}
                {onPhone ? t("sticker.makePhone") : t("sticker.makeWeb")}
              </Button>
              <div className="flex flex-col flex-wrap gap-2 sm:flex-row">
                <Button type="button" variant="outline" disabled={!image || exporting !== null} onClick={() => void sendPhotoFallback()}>
                  <MessageCircle />
                  {t("sticker.sendPhoto")}
                </Button>
                <Button type="button" variant="ghost" disabled={!image || exporting !== null} onClick={() => void downloadWebp()}>
                  {exporting === "webp" ? <Loader2 className="animate-spin" /> : <Download />}
                  {t("sticker.webp")}
                </Button>
              </div>
            </div>

            {(galleryFile || desktopReady) && (
              <div className="space-y-3 rounded-xl border-2 border-ink bg-mint/25 p-4 text-sm">
                <p className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-4 w-4" />
                  {galleryFile
                    ? t("sticker.fileReady", { name: galleryFile.filename, size: galleryFile.label })
                    : t("sticker.fileReadyShort")}
                </p>
                <p className="text-muted-foreground">{onPhone ? t("sticker.readyPhone") : t("sticker.readyWeb")}</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="secondary" onClick={() => void sendToWhatsAppChat()}>
                    <Sticker />
                    {t("sticker.again")}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => openWhatsAppWeb()}>
                    {t("sticker.openWeb")}
                  </Button>
                </div>
              </div>
            )}

            {webpFile && (
              <p className="text-sm text-muted-foreground">
                {t("sticker.packFile", { name: webpFile.filename, size: webpFile.label })} ·{" "}
                {webpFile.blob.size <= STICKER_MAX_BYTES ? t("sticker.under100") : t("sticker.over100")}
              </p>
            )}

            <div className="space-y-4 rounded-xl border-2 border-ink/20 bg-secondary/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-extrabold">{t("sticker.soundTitle")}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{t("sticker.soundText")}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!showAudioTools) audioInputRef.current?.click();
                    setShowAudioTools((value) => !value);
                  }}
                >
                  <Music />
                  {showAudioTools ? t("sticker.hide") : t("sticker.addAudio")}
                </Button>
              </div>

              {showAudioTools && (
                <>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="secondary" onClick={() => audioInputRef.current?.click()}>
                      <Music />
                      {audioName ? t("sticker.replaceAudio") : t("sticker.chooseAudio")}
                    </Button>
                    {audioBuffer && (
                      <Button type="button" size="sm" variant="outline" onClick={() => void previewAudio()}>
                        <Play />
                        {t("sticker.preview")}
                      </Button>
                    )}
                  </div>
                  {audioUrl && <audio ref={audioRef} src={audioUrl} preload="auto" className="hidden" />}
                  {audioBuffer && (
                    <>
                      <p className="text-sm text-muted-foreground">
                        <span dir="auto">{audioName}</span> · {formatTime(audioDuration)}
                      </p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label={t("sticker.start")} value={formatTime(clipStart)}>
                          <Slider
                            min={0}
                            max={Math.max(0, audioDuration - 0.4)}
                            step={0.1}
                            value={[clipStart]}
                            onValueChange={([value]) => setClipStart(value)}
                          />
                        </Field>
                        <Field label={t("sticker.length")} value={formatTime(clip?.duration ?? clipLength)}>
                          <Slider
                            min={0.4}
                            max={maxClip}
                            step={0.1}
                            value={[Math.min(clipLength, maxClip)]}
                            onValueChange={([value]) => setClipLength(value)}
                          />
                        </Field>
                      </div>
                      <Button type="button" variant="outline" disabled={!image || exporting !== null} onClick={() => void downloadClip()}>
                        {exporting === "video" ? <Loader2 className="animate-spin" /> : <Video />}
                        {exporting === "video"
                          ? t("sticker.recording", { time: formatTime(recordProgress) })
                          : t("sticker.downloadVideo")}
                      </Button>
                    </>
                  )}
                  {clipFile && (
                    <p className="text-sm text-muted-foreground">
                      {t("sticker.videoFile", { name: clipFile.filename, size: clipFile.label })}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

function Field({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <Label className="font-semibold">{label}</Label>
        {value && <span className="text-xs tabular-nums text-muted-foreground">{value}</span>}
      </div>
      {children}
    </div>
  );
}

export default StickerMaker;
