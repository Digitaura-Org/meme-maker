import db from "../db/database.js";
import type { Category, Subcategory } from "../types/index.js";
import { sharedLangs } from "../lib/audience.js";
import { LANGS, LEGAL_PAGES, absolute, alternates, categoryPath, escapeHtml, memeImage, memePath, templatePath, templates, withLang } from "./common.js";

const MAX_MEMES = 10000; // x 4 languages stays under the 50,000 URL limit

export async function renderSitemap(origin: string) {
  const [categories, memes] = await Promise.all([db.getCategories({}), db.getMemes({ limit: MAX_MEMES, site: {} })]);
  const day = (value?: string) => (value ? new Date(value).toISOString().slice(0, 10) : undefined);

  const entries: { path: string; lastmod?: string; image?: string; langs?: string[] }[] = [
    { path: "/", lastmod: day(memes[0]?.created_at) },
    { path: "/generator" },
    { path: "/stickers" },
    ...templates.map((t) => ({ path: templatePath(t.id), image: t.image })),
    ...LEGAL_PAGES.map((key) => ({ path: `/${key}` })),
  ];

  // Where each meme appears: it also follows its category and subcategory.
  const memeLangs = new Map(
    memes.map((m) => {
      const category = categories.find((c) => c.id === m.category_id);
      return [m.id, sharedLangs(m, category, category?.subcategories?.find((s) => s.id === m.subcategory_id))];
    }),
  );

  // Memes are newest first, so the first match is when a listing last gained one.
  // updated_at is not used: every like and download changes it. Empty listings are left out.
  const addListing = (category: Category, sub?: Subcategory) => {
    const listed = memes.filter((m) => m.category_id === category.id && (!sub || m.subcategory_id === sub.id));
    const langs = LANGS.filter((l) => listed.some((m) => memeLangs.get(m.id)?.includes(l)));
    if (langs.length) entries.push({ path: categoryPath(category.id, sub?.id), lastmod: day(listed[0].created_at), langs });
  };
  for (const category of categories) {
    addListing(category);
    for (const sub of category.subcategories ?? []) addListing(category, sub);
  }
  for (const meme of memes) {
    entries.push({ path: memePath(meme.id), lastmod: day(meme.created_at), image: memeImage(meme), langs: memeLangs.get(meme.id) });
  }

  const urls = entries.flatMap((entry) => {
    const langs = entry.langs ?? LANGS;
    if (langs.length === 0) return [];
    const links = alternates(entry.path, langs)
      .map(([l, href]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${escapeHtml(origin + href)}"/>`)
      .join("");
    const lastmod = entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : "";
    const image = entry.image
      ? `<image:image><image:loc>${escapeHtml(absolute(origin, entry.image))}</image:loc></image:image>`
      : "";
    return langs.map((l) => `<url><loc>${escapeHtml(origin + withLang(entry.path, l))}</loc>${lastmod}${links}${image}</url>`);
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`;
}
