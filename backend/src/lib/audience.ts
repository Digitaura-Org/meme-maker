/** Who sees a meme, category or subcategory: its language, and whether the site shows it at all. */
import type { RequestHandler } from "express";

/** The site's languages. Matches LANGUAGES in src/i18n/translations.ts. */
export const SITE_LANGS = ["en", "ar", "es", "fr"] as const;

export interface Audience {
  /** The one language it appears in, or "all" (default) */
  language?: string;
  /** Whether the site shows it (default true) */
  visible?: boolean;
}

/**
 * The languages in which all of these appear. A meme also follows its category and
 * subcategory, so pass those too; the list is empty when their languages contradict.
 */
export const sharedLangs = (...items: (Audience | undefined)[]): string[] =>
  SITE_LANGS.filter((lang) => items.every((item) => !item?.language || item.language === "all" || item.language === lang));

/** Checks the two fields on a create or update. Uploads arrive as form data, where booleans are strings. */
export const parseAudience: RequestHandler = (req, res, next) => {
  const body = req.body ?? {};
  if (body.language !== undefined && body.language !== "all" && !SITE_LANGS.includes(body.language)) {
    return res.status(400).json({ error: "Unknown language" });
  }
  if (body.visible !== undefined) body.visible = body.visible === true || body.visible === "true";
  next();
};
