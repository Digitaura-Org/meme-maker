import db from "../db/database.js";
import type { Category, Subcategory } from "../types/index.js";
import { LANGS, LEGAL_PAGES, absolute, categoryPath, escapeHtml, memeImage, memePath, templatePath, templates, withLang } from "./common.js";

const MAX_MEMES = 10000; // x 4 languages stays under the 50,000 URL limit

export async function renderSitemap(origin: string) {
  const [categories, memes] = await Promise.all([db.getCategories(), db.getMemes({ limit: MAX_MEMES })]);
  const day = (value?: string) => (value ? new Date(value).toISOString().slice(0, 10) : undefined);

  const entries: { path: string; lastmod?: string; image?: string }[] = [
    { path: "/", lastmod: day(memes[0]?.created_at) },
    { path: "/generator" },
    { path: "/stickers" },
    ...templates.map((t) => ({ path: templatePath(t.id), image: t.image })),
    ...LEGAL_PAGES.map((key) => ({ path: `/${key}` })),
  ];

  // Memes are newest first, so the first match is when a listing last gained one.
  // updated_at is not used: every like and download changes it. Empty listings are left out.
  const addListing = (category: Category, sub?: Subcategory) => {
    const latest = memes.find((m) => m.category_id === category.id && (!sub || m.subcategory_id === sub.id));
    if (latest) entries.push({ path: categoryPath(category.id, sub?.id), lastmod: day(latest.created_at) });
  };
  for (const category of categories) {
    addListing(category);
    for (const sub of category.subcategories ?? []) addListing(category, sub);
  }
  for (const meme of memes) {
    entries.push({ path: memePath(meme.id), lastmod: day(meme.created_at), image: memeImage(meme) });
  }

  const urls = entries.flatMap((entry) => {
    const alternates = [...LANGS.map((l) => [l, withLang(entry.path, l)]), ["x-default", entry.path]]
      .map(([l, href]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${escapeHtml(origin + href)}"/>`)
      .join("");
    const lastmod = entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : "";
    const image = entry.image
      ? `<image:image><image:loc>${escapeHtml(absolute(origin, entry.image))}</image:loc></image:image>`
      : "";
    return LANGS.map((l) => `<url><loc>${escapeHtml(origin + withLang(entry.path, l))}</loc>${lastmod}${alternates}${image}</url>`);
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`;
}
