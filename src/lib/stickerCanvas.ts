export const STICKER_SIZE = 512;
export const STICKER_MAX_BYTES = 100 * 1024;

export interface StickerDrawOptions {
  image: CanvasImageSource;
  imageWidth: number;
  imageHeight: number;
  zoom: number;
  panX: number;
  panY: number;
  padding: number;
  outline: number;
  shape: "square" | "circle";
  caption: string;
  captionSize: number;
  background: string | null;
  knockoutLight: boolean;
}

let layerCanvas: HTMLCanvasElement | null = null;
let maskCanvas: HTMLCanvasElement | null = null;

function scratch(kind: "layer" | "mask") {
  const existing = kind === "layer" ? layerCanvas : maskCanvas;
  const canvas = existing ?? document.createElement("canvas");
  canvas.width = STICKER_SIZE;
  canvas.height = STICKER_SIZE;
  if (kind === "layer") layerCanvas = canvas;
  else maskCanvas = canvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not prepare the sticker canvas.");
  ctx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

export function placeImage(options: StickerDrawOptions) {
  const inset = Math.max(0, options.padding) + Math.max(0, options.outline);
  const box = Math.max(32, STICKER_SIZE - inset * 2);
  const scale = Math.min(box / options.imageWidth, box / options.imageHeight) * options.zoom;
  const w = options.imageWidth * scale;
  const h = options.imageHeight * scale;
  return {
    x: (STICKER_SIZE - w) / 2 + options.panX,
    y: (STICKER_SIZE - h) / 2 + options.panY,
    w,
    h,
    radius: box / 2,
  };
}

function knockoutLightPixels(ctx: CanvasRenderingContext2D) {
  const image = ctx.getImageData(0, 0, STICKER_SIZE, STICKER_SIZE);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    if (min > 228 && max - min < 22) {
      const fade = Math.min(1, (min - 228) / 27);
      data[i + 3] = Math.round(data[i + 3] * (1 - fade));
    }
  }
  ctx.putImageData(image, 0, 0);
}

function paintSilhouette(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement) {
  const image = source.getContext("2d", { willReadFrequently: true })?.getImageData(0, 0, STICKER_SIZE, STICKER_SIZE);
  if (!image) return;
  const copy = new ImageData(STICKER_SIZE, STICKER_SIZE);
  for (let i = 0; i < image.data.length; i += 4) {
    const alpha = image.data[i + 3];
    if (alpha < 12) continue;
    copy.data[i] = 255;
    copy.data[i + 1] = 255;
    copy.data[i + 2] = 255;
    copy.data[i + 3] = alpha;
  }
  ctx.putImageData(copy, 0, 0);
}

function wrapCaption(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(next).width > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

export function drawSticker(ctx: CanvasRenderingContext2D, options: StickerDrawOptions) {
  const { canvas: layer, ctx: layerCtx } = scratch("layer");
  const placed = placeImage(options);

  layerCtx.drawImage(options.image, placed.x, placed.y, placed.w, placed.h);
  if (options.knockoutLight) knockoutLightPixels(layerCtx);

  if (options.shape === "circle") {
    layerCtx.globalCompositeOperation = "destination-in";
    layerCtx.beginPath();
    layerCtx.arc(STICKER_SIZE / 2, STICKER_SIZE / 2, placed.radius, 0, Math.PI * 2);
    layerCtx.fill();
    layerCtx.globalCompositeOperation = "source-over";
  }

  ctx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (options.background) {
    ctx.fillStyle = options.background;
    ctx.fillRect(0, 0, STICKER_SIZE, STICKER_SIZE);
  }

  const outline = Math.max(0, options.outline);
  if (outline > 0) {
    const { canvas: mask, ctx: maskCtx } = scratch("mask");
    paintSilhouette(maskCtx, layer);
    const steps = Math.max(16, Math.round(outline * 2.2));
    for (let i = 0; i < steps; i += 1) {
      const angle = (i / steps) * Math.PI * 2;
      ctx.drawImage(mask, Math.cos(angle) * outline, Math.sin(angle) * outline);
    }
    ctx.drawImage(mask, 0, 0);
  }

  ctx.drawImage(layer, 0, 0);
  drawCaption(ctx, options.caption, options.captionSize);
}

function drawCaption(ctx: CanvasRenderingContext2D, caption: string, captionSize: number) {
  const text = caption.trim();
  if (!text) return;

  const size = Math.max(18, captionSize);
  ctx.font = `700 ${size}px Rubik, Cairo, "Segoe UI Emoji", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  const lines = wrapCaption(ctx, text, STICKER_SIZE - 64);
  const lineHeight = size * 1.15;
  const bottom = STICKER_SIZE - 28 - size / 2;
  const start = bottom - (lines.length - 1) * lineHeight;

  lines.forEach((line, index) => {
    const y = start + index * lineHeight;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.92)";
    ctx.lineWidth = Math.max(6, size / 5);
    ctx.strokeText(line, STICKER_SIZE / 2, y);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(line, STICKER_SIZE / 2, y);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Could not export the sticker."));
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });
}

export function browserSupportsWebp() {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  return canvas.toDataURL("image/webp").startsWith("data:image/webp");
}

export async function exportGalleryPng(canvas: HTMLCanvasElement) {
  const blob = await canvasToBlob(canvas, "image/png");
  return {
    blob,
    filename: "whatsapp-sticker.png",
    mimeType: "image/png",
  };
}

export async function exportWhatsAppWebp(canvas: HTMLCanvasElement) {
  if (!browserSupportsWebp()) {
    const png = await exportGalleryPng(canvas);
    return { ...png, quality: 1, withinLimit: false, format: "png" as const };
  }

  let quality = 0.92;
  let blob = await canvasToBlob(canvas, "image/webp", quality);
  while (blob.size > STICKER_MAX_BYTES && quality > 0.08) {
    quality = Math.round((quality - 0.06) * 100) / 100;
    blob = await canvasToBlob(canvas, "image/webp", quality);
  }

  return {
    blob,
    filename: "whatsapp-sticker.webp",
    mimeType: "image/webp",
    quality,
    withinLimit: blob.size <= STICKER_MAX_BYTES,
    format: "webp" as const,
  };
}

/** @deprecated Prefer exportGalleryPng for WhatsApp Create, or exportWhatsAppWebp for packs. */
export async function exportWhatsAppSticker(canvas: HTMLCanvasElement) {
  return exportWhatsAppWebp(canvas);
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb >= 10 ? kb.toFixed(0) : kb.toFixed(1)} KB`;
}
