import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import type { Meme } from "../types/index.js";

// backend/src/seo and backend/dist/seo are both three levels below the repo root.
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const DIST = path.join(ROOT, "dist");

export type Text = { title: string; description: string };
type PageKey = "home" | "generator" | "stickers" | "category" | "meme" | "notFound" | "admin";
type LangCopy = { brand: string; locale: string; dir: string } & Record<PageKey, Text>;

/** Titles and descriptions, shared with the frontend. */
export const copy: Record<string, LangCopy> = JSON.parse(fs.readFileSync(path.join(ROOT, "shared/seo.json"), "utf8"));
export const LANGS = Object.keys(copy);
export const DEFAULT_LANG = "en";

export interface Page extends Text {
  /** Path without a language, e.g. /memes/classic */
  path: string;
  heading: string;
  status?: number;
  noindex?: boolean;
  image?: string;
  ogType?: string;
  links?: { href: string; text: string }[];
  jsonLd?: object[];
}

export const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export const localized = (lang: string, name: string, nameAr?: string | null) =>
  lang === "ar" && nameAr?.trim() ? nameAr : name;

/** English lives at the plain URL; other languages add ?lang=. Matches src/lib/seo.ts. */
export const withLang = (pathname: string, lang: string) => (lang === DEFAULT_LANG ? pathname : `${pathname}?lang=${lang}`);

export const categoryPath = (categoryId: string, subcategoryId?: string) =>
  `/memes/${encodeURIComponent(categoryId)}${subcategoryId ? `/${encodeURIComponent(subcategoryId)}` : ""}`;

export const memePath = (id: string) => `/meme/${encodeURIComponent(id)}`;

export const absolute = (origin: string, url: string) =>
  /^https?:\/\//i.test(url) ? url : `${origin}${url.startsWith("/") ? url : `/${url}`}`;

/** A picture that represents the meme, if it has one (a video file can't be used as an image). */
export const memeImage = (meme: Meme) => (meme.type === "video" ? meme.thumbnail || undefined : meme.url);
