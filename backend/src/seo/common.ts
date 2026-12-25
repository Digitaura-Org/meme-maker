import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import type { Meme } from "../types/index.js";

// backend/src/seo and backend/dist/seo are both three levels below the repo root.
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const DIST = path.join(ROOT, "dist");

export type Text = { title: string; description: string };
export const LEGAL_PAGES = ["about", "privacy", "terms", "contact", "dmca"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];
type PageKey =
  | "home" | "generator" | "stickers" | "category" | "meme" | "notFound" | "admin"
  | "search" | "searchEmpty" | "template" | "untitledMeme" | LegalPage;
type LangCopy = { brand: string; locale: string; dir: string; faq: { question: string; answer: string }[] } & Record<PageKey, Text> & {
  /** Stands in for the title of a meme that has none, or hides it */
  untitledMeme: { name: string };
};

/** Titles, descriptions and the FAQ, shared with the frontend. */
export const copy: Record<string, LangCopy> = JSON.parse(fs.readFileSync(path.join(ROOT, "shared/seo.json"), "utf8"));

export interface Template {
  id: string;
  name: string;
  nameAr: string;
  image: string;
}

/** The meme generator's templates, shared with the frontend. */
export const templates: Template[] = JSON.parse(fs.readFileSync(path.join(ROOT, "shared/templates.json"), "utf8")).templates;

export const templatePath = (id: string) => `/template/${encodeURIComponent(id)}`;
export const LANGS = Object.keys(copy);
export const DEFAULT_LANG = "en";

export interface Page extends Text {
  /** Path without a language, e.g. /memes/classic */
  path: string;
  heading: string;
  status?: number;
  noindex?: boolean;
  /** The languages this page exists in, when not all of them */
  langs?: string[];
  image?: string;
  ogType?: string;
  links?: { href: string; text: string }[];
  jsonLd?: object[];
}

export const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export const localized = (lang: string, name: string, nameAr?: string | null) =>
  lang === "ar" && nameAr?.trim() ? nameAr : name;

/** The title the site may show for a meme, or "" if it has none or hides it. Matches src/lib/seo.ts. */
export const visibleTitle = (lang: string, meme: Meme) =>
  meme.showTitle === false ? "" : localized(lang, meme.title, meme.titleAr) || meme.titleAr;

/** English lives at the plain URL; other languages add ?lang=. Matches src/lib/seo.ts. */
export const withLang = (pathname: string, lang: string) =>
  lang === DEFAULT_LANG ? pathname : `${pathname}${pathname.includes("?") ? "&" : "?"}lang=${lang}`;

/** The address search engines should index: a page opened in a language it isn't in points to one it is. */
export const canonicalPath = (pathname: string, lang: string, langs = LANGS) =>
  withLang(pathname, langs.includes(lang) ? lang : langs[0]);

/** [hreflang, path] for each language version of a page. */
export const alternates = (pathname: string, langs = LANGS): [string, string][] => [
  ...langs.map((l): [string, string] => [l, withLang(pathname, l)]),
  ["x-default", canonicalPath(pathname, DEFAULT_LANG, langs)],
];

export const categoryPath = (categoryId: string, subcategoryId?: string) =>
  `/memes/${encodeURIComponent(categoryId)}${subcategoryId ? `/${encodeURIComponent(subcategoryId)}` : ""}`;

export const memePath = (id: string) => `/meme/${encodeURIComponent(id)}`;

export const absolute = (origin: string, url: string) =>
  /^https?:\/\//i.test(url) ? url : `${origin}${url.startsWith("/") ? url : `/${url}`}`;

/** A picture that represents the meme, if it has one (a video file can't be used as an image). */
export const memeImage = (meme: Meme) => (meme.type === "video" ? meme.thumbnail || undefined : meme.url);
