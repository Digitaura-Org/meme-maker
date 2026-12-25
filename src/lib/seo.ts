import { useEffect } from "react";
import copy from "../../shared/seo.json";
import { useI18n } from "@/i18n/I18nProvider";
import type { Lang } from "@/i18n/translations";
import type { Meme } from "@/lib/api";

export type SeoPage =
  | "home" | "generator" | "stickers" | "category" | "meme" | "untitledMeme" | "notFound" | "admin"
  | "search" | "searchEmpty" | "template" | "about" | "privacy" | "terms" | "contact" | "dmca";

export const categoryPath = (categoryId: string, subcategoryId?: string | null) =>
  `/memes/${encodeURIComponent(categoryId)}${subcategoryId ? `/${encodeURIComponent(subcategoryId)}` : ""}`;

export const memePath = (id: string) => `/meme/${encodeURIComponent(id)}`;

export const templatePath = (id: string) => `/template/${encodeURIComponent(id)}`;

/** English lives at the plain URL; other languages add ?lang=. Matches backend/src/seo/common.ts. */
export const pageUrl = (path: string, lang: Lang, origin = window.location.origin) =>
  `${origin}${path}${lang === "en" ? "" : `${path.includes("?") ? "&" : "?"}lang=${lang}`}`;

export function seoText(lang: Lang, page: SeoPage, vars: Record<string, string> = {}) {
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (match, key) => vars[key] ?? match);
  return { title: fill(copy[lang][page].title), description: fill(copy[lang][page].description) };
}

/** The title the site may show for a meme, or "" if it has none or hides it. Matches backend/src/seo/common.ts. */
export const visibleTitle = (lang: Lang, meme: Meme) =>
  meme.showTitle === false ? "" : (lang === "ar" && meme.titleAr.trim()) || meme.title || meme.titleAr;

/** What to call a meme without a visible title in alt text, tabs and shared links. */
export const untitledName = (lang: Lang, categoryName = copy[lang].brand) =>
  copy[lang].untitledMeme.name.replace("{name}", categoryName);

function headElement(selector: string, create: () => HTMLElement) {
  const existing = document.head.querySelector<HTMLElement>(selector);
  if (existing) return existing;
  return document.head.appendChild(create());
}

function setMeta(name: string, content: string) {
  headElement(`meta[name="${name}"]`, () => Object.assign(document.createElement("meta"), { name })).setAttribute("content", content);
}

/**
 * Keeps the title, description and canonical link right while moving around the app.
 * The full set of tags (previews, languages, structured data) comes from the server,
 * see backend/src/seo. Pass `langs` when the page isn't in every language. Pass null while the page's data is still loading.
 */
export function useSeo(options: { page: SeoPage; path?: string; vars?: Record<string, string>; noindex?: boolean; langs?: Lang[] } | null) {
  const { lang } = useI18n();
  const text = options && seoText(lang, options.page, options.vars);
  const title = text?.title;
  const description = text?.description;
  const path = options?.path;
  const noindex = options?.noindex;
  const langs = options?.langs;
  const canonicalLang = langs?.length && !langs.includes(lang) ? langs[0] : lang;

  useEffect(() => {
    if (!title) return;
    document.title = title;
    setMeta("description", description);

    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (path) {
      // Keep the server's origin (SITE_URL) when it sent one.
      const url = pageUrl(path, canonicalLang, canonical ? new URL(canonical.href).origin : undefined);
      (canonical ?? document.head.appendChild(Object.assign(document.createElement("link"), { rel: "canonical" }))).href = url;
    } else {
      // Not found and admin pages. Other pages keep the robots tag the server sent.
      canonical?.remove();
    }
    if (!path || noindex) setMeta("robots", "noindex, follow");
  }, [title, description, path, canonicalLang, noindex]);
}
