/**
 * Small preview images for meme cards, and clean file extensions.
 *
 * Cards are about 200px wide, so they load a 480px WebP instead of the original.
 * Files are saved with an extension that matches their type: phones and WhatsApp
 * won't preview ".jfif", the name Windows gives some JPEGs.
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";
import pool from "../db/mysql.js";
import { uploadDir } from "../middleware/upload.js";

const THUMB_DIR = path.join(uploadDir, "thumbs");
const THUMB_WIDTH = 480;

fs.mkdirSync(THUMB_DIR, { recursive: true });

/** Makes /uploads/thumbs/<name>.webp from an uploaded picture and returns its URL, or undefined if it can't. */
export async function makeThumbnail(fileName: string): Promise<string | undefined> {
  const source = path.join(uploadDir, fileName);
  const name = `${path.parse(fileName).name}.webp`;
  try {
    await sharp(source, { animated: false })
      .rotate() // respect the phone's orientation flag
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .webp({ quality: 78 })
      .toFile(path.join(THUMB_DIR, name));
    return `/uploads/thumbs/${name}`;
  } catch (error) {
    console.error(`Could not make a thumbnail for ${fileName}:`, error);
    return undefined;
  }
}

export function removeUpload(url?: string | null) {
  if (!url?.startsWith("/uploads/")) return;
  const file = path.join(uploadDir, url.slice("/uploads/".length));
  if (!file.startsWith(uploadDir)) return;
  fs.promises.unlink(file).catch(() => undefined);
}

/**
 * Fixes memes uploaded before thumbnails existed: renames .jfif files to .jpg and
 * makes the missing thumbnails. Runs once at start-up; already-fixed memes are skipped.
 */
export async function backfillMedia() {
  const [memes] = (await pool.query(
    "SELECT id, type, url, thumbnail FROM memes WHERE url LIKE '/uploads/%' AND type <> 'video'",
  )) as [any[], any];

  for (const meme of memes) {
    let url: string = meme.url;
    let thumbnail: string | null = meme.thumbnail;

    if (/\.jfif$/i.test(url)) {
      const renamed = url.replace(/\.jfif$/i, ".jpg");
      try {
        await fs.promises.rename(path.join(uploadDir, path.basename(url)), path.join(uploadDir, path.basename(renamed)));
        if (thumbnail === url) thumbnail = renamed;
        url = renamed;
      } catch (error) {
        console.error(`Could not rename ${url}:`, error);
      }
    }

    if (!thumbnail || thumbnail === url || !thumbnail.startsWith("/uploads/thumbs/")) {
      thumbnail = (await makeThumbnail(path.basename(url))) ?? thumbnail;
    }

    if (url !== meme.url || thumbnail !== meme.thumbnail) {
      await pool.query("UPDATE memes SET url = ?, thumbnail = ? WHERE id = ?", [url, thumbnail, meme.id]);
      console.log(`Updated media for meme ${meme.id}`);
    }
  }
}
