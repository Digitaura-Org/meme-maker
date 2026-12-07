/** Works out the title, description, links and structured data for each public URL. */
import db from "../db/database.js";
import type { Meme } from "../types/index.js";
import { absolute, categoryPath, copy, localized, memeImage, memePath, withLang, type Page } from "./common.js";

const fill = (text: string, vars: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (match, key) => vars[key] ?? match);

const toolName = (lang: string, key: "generator" | "stickers") => copy[lang][key].title.split(" | ")[0];

const memeLinks = (memes: Meme[], lang: string) =>
  memes.map((m) => ({ href: withLang(memePath(m.id), lang), text: localized(lang, m.title, m.titleAr) }));

const schema = (type: string, fields: object) => ({ "@context": "https://schema.org", "@type": type, ...fields });

const breadcrumbs = (origin: string, lang: string, items: { name: string; path: string }[]) =>
  schema("BreadcrumbList", {
    itemListElement: [{ name: copy[lang].brand, path: "/" }, ...items].map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: origin + withLang(item.path, lang),
    })),
  });

async function homePage(origin: string, lang: string): Promise<Page> {
  const [categories, memes] = await Promise.all([db.getCategories(), db.getMemes({ limit: 30 })]);
  const { title, description } = copy[lang].home;
  return {
    path: "/",
    title,
    description,
    heading: title,
    links: [
      ...(["generator", "stickers"] as const).map((key) => ({ href: withLang(`/${key}`, lang), text: toolName(lang, key) })),
      ...categories.map((c) => ({ href: withLang(categoryPath(c.id), lang), text: localized(lang, c.name, c.nameAr) })),
      ...memeLinks(memes, lang),
    ],
    jsonLd: [schema("WebSite", { name: copy[lang].brand, url: `${origin}/`, description, inLanguage: lang })],
  };
}

function toolPage(origin: string, lang: string, key: "generator" | "stickers"): Page {
  const { title, description } = copy[lang][key];
  const name = toolName(lang, key);
  return {
    path: `/${key}`,
    title,
    description,
    heading: name,
    jsonLd: [
      schema("WebApplication", {
        name,
        description,
        url: origin + withLang(`/${key}`, lang),
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Any",
        inLanguage: lang,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      }),
    ],
  };
}

async function categoryPage(origin: string, lang: string, categoryId: string, subcategoryId?: string): Promise<Page | null> {
  const category = await db.getCategoryById(categoryId);
  if (!category) return null;
  const sub = subcategoryId ? category.subcategories?.find((s) => s.id === subcategoryId) : undefined;
  if (subcategoryId && !sub) return null;

  const memes = await db.getMemes({ category: category.id, subcategory: sub?.id, limit: 30 });
  const categoryName = localized(lang, category.name, category.nameAr);
  const subName = sub && localized(lang, sub.name, sub.nameAr);
  const name = subName ? `${subName} – ${categoryName}` : categoryName;
  const pathname = categoryPath(category.id, sub?.id);

  return {
    path: pathname,
    title: fill(copy[lang].category.title, { name }),
    description: fill(copy[lang].category.description, { name }),
    heading: name,
    // An empty listing has nothing to rank; it becomes indexable with its first meme.
    noindex: memes.length === 0,
    image: memes.map(memeImage).find(Boolean),
    links: [
      ...(sub ? [] : category.subcategories ?? []).map((s) => ({
        href: withLang(categoryPath(category.id, s.id), lang),
        text: localized(lang, s.name, s.nameAr),
      })),
      ...memeLinks(memes, lang),
    ],
    jsonLd: [
      breadcrumbs(origin, lang, [
        { name: categoryName, path: categoryPath(category.id) },
        ...(subName ? [{ name: subName, path: pathname }] : []),
      ]),
    ],
  };
}

async function memePage(origin: string, lang: string, id: string): Promise<Page | null> {
  const meme = await db.getMemeById(id);
  if (!meme) return null;
  const category = await db.getCategoryById(meme.category_id);
  const sameCategory = await db.getMemes({ category: meme.category_id, limit: 11 });
  const related = sameCategory.filter((m) => m.id !== meme.id).slice(0, 10);

  const title = localized(lang, meme.title, meme.titleAr);
  const name = category ? localized(lang, category.name, category.nameAr) : copy[lang].brand;
  const description = fill(copy[lang].meme.description, { title, name });
  const image = memeImage(meme);
  const media = {
    name: title,
    description,
    contentUrl: absolute(origin, meme.url),
    uploadDate: meme.created_at ? new Date(meme.created_at).toISOString() : undefined,
  };

  const jsonLd: object[] = [
    breadcrumbs(origin, lang, [
      ...(category ? [{ name, path: categoryPath(category.id) }] : []),
      { name: title, path: memePath(meme.id) },
    ]),
  ];
  if (meme.type !== "video") jsonLd.push(schema("ImageObject", media));
  // Google requires a thumbnail for videos, so one without it gets no video markup.
  else if (image) jsonLd.push(schema("VideoObject", { ...media, thumbnailUrl: absolute(origin, image) }));

  return {
    path: memePath(meme.id),
    title: fill(copy[lang].meme.title, { title }),
    description,
    heading: title,
    image,
    ogType: "article",
    links: [
      ...(category ? [{ href: withLang(categoryPath(category.id), lang), text: name }] : []),
      ...memeLinks(related, lang),
    ],
    jsonLd,
  };
}

export async function resolvePage(origin: string, lang: string, pathname: string): Promise<Page> {
  const plain = (key: "notFound" | "admin"): Page => ({
    ...copy[lang][key],
    path: pathname,
    heading: copy[lang][key].title,
    noindex: true,
  });
  const notFound: Page = { ...plain("notFound"), status: 404 };

  let parts: string[];
  try {
    parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return notFound; // malformed %-encoding
  }
  const [section, id, subId] = parts;

  if (parts.length === 0) return homePage(origin, lang);
  if (section === "admin") return plain("admin");
  if (parts.length === 1 && (section === "generator" || section === "stickers")) return toolPage(origin, lang, section);
  if (section === "memes" && (parts.length === 2 || parts.length === 3)) {
    return (await categoryPage(origin, lang, id, subId)) ?? notFound;
  }
  if (section === "meme" && parts.length === 2) return (await memePage(origin, lang, id)) ?? notFound;
  return notFound;
}
