/** Works out the title, description, links and structured data for each public URL. */
import db from "../db/database.js";
import type { Meme } from "../types/index.js";
import { sharedLangs } from "../lib/audience.js";
import {
  LEGAL_PAGES,
  absolute,
  categoryPath,
  copy,
  localized,
  memeImage,
  memePath,
  templatePath,
  templates,
  visibleTitle,
  withLang,
  type LegalPage,
  type Page,
} from "./common.js";

const fill = (text: string, vars: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (match, key) => vars[key] ?? match);

const toolName = (lang: string, key: "generator" | "stickers") => copy[lang][key].title.split(" | ")[0];

/** What to call a meme in links and tags; one without a visible title is named after its category. */
const memeName = (meme: Meme, lang: string, categoryName = copy[lang].brand) =>
  visibleTitle(lang, meme) || fill(copy[lang].untitledMeme.name, { name: categoryName });

const memeLinks = (memes: Meme[], lang: string, categoryName: (meme: Meme) => string | undefined) =>
  memes.map((m) => ({ href: withLang(memePath(m.id), lang), text: memeName(m, lang, categoryName(m)) }));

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
  const [categories, memes] = await Promise.all([db.getCategories({ lang }), db.getMemes({ limit: 30, site: { lang } })]);
  const { title, description } = copy[lang].home;
  return {
    path: "/",
    title,
    description,
    heading: title,
    links: [
      ...(["generator", "stickers"] as const).map((key) => ({ href: withLang(`/${key}`, lang), text: toolName(lang, key) })),
      ...categories.filter((c) => sharedLangs(c).includes(lang)).map((c) => ({ href: withLang(categoryPath(c.id), lang), text: localized(lang, c.name, c.nameAr) })),
      ...memeLinks(memes, lang, (m) => {
        const category = categories.find((c) => c.id === m.category_id);
        return category && localized(lang, category.name, category.nameAr);
      }),
    ],
    jsonLd: [
      schema("WebSite", {
        name: copy[lang].brand,
        url: `${origin}/`,
        description,
        inLanguage: lang,
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${origin}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      }),
      // Same questions and answers as the FAQ on the page (src/components/Faq.tsx)
      schema("FAQPage", {
        mainEntity: copy[lang].faq.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      }),
    ],
  };
}

function templatePage(origin: string, lang: string, id: string): Page | null {
  const template = templates.find((t) => t.id === id);
  if (!template) return null;
  const name = localized(lang, template.name, template.nameAr);
  const fill2 = (text: string) => fill(text, { name });
  return {
    path: templatePath(template.id),
    title: fill2(copy[lang].template.title),
    description: fill2(copy[lang].template.description),
    heading: name,
    image: template.image,
    links: [
      { href: withLang(`/generator?template=${template.id}`, lang), text: toolName(lang, "generator") },
      ...templates
        .filter((t) => t.id !== template.id)
        .map((t) => ({ href: withLang(templatePath(t.id), lang), text: localized(lang, t.name, t.nameAr) })),
    ],
    jsonLd: [
      breadcrumbs(origin, lang, [
        { name: toolName(lang, "generator"), path: "/generator" },
        { name, path: templatePath(template.id) },
      ]),
      schema("ImageObject", { name, contentUrl: absolute(origin, template.image) }),
    ],
  };
}

function legalPage(lang: string, key: LegalPage): Page {
  const { title, description } = copy[lang][key];
  return { path: `/${key}`, title, description, heading: title.split(" | ")[0] };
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
  if (!category?.visible) return null;
  const subcategories = category.subcategories?.filter((s) => s.visible) ?? [];
  const sub = subcategoryId ? subcategories.find((s) => s.id === subcategoryId) : undefined;
  if (subcategoryId && !sub) return null;

  // A category in one language only: its page in the others points search engines to that one.
  const langs = sharedLangs(category, sub);
  if (langs.length === 0) return null;
  const memes = await db.getMemes({
    category: category.id,
    subcategory: sub?.id,
    limit: 30,
    site: { lang: langs.includes(lang) ? lang : langs[0] },
  });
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
    langs,
    image: memes.map(memeImage).find(Boolean),
    links: [
      ...(sub ? [] : subcategories.filter((s) => sharedLangs(s).includes(lang))).map((s) => ({
        href: withLang(categoryPath(category.id, s.id), lang),
        text: localized(lang, s.name, s.nameAr),
      })),
      ...memeLinks(memes, lang, () => categoryName),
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
  const meme = await db.getSiteMeme(id);
  if (!meme) return null;
  const category = await db.getCategoryById(meme.category_id);
  const shared = sharedLangs(meme, category, category?.subcategories?.find((s) => s.id === meme.subcategory_id));
  // Opened by its link, a meme shows in any language; search engines are pointed to its own.
  const langs = shared.length ? shared : sharedLangs(meme);
  const sameCategory = await db.getMemes({
    category: meme.category_id,
    limit: 11,
    site: { lang: langs.includes(lang) ? lang : langs[0] },
  });
  const related = sameCategory.filter((m) => m.id !== meme.id).slice(0, 10);

  const name = category ? localized(lang, category.name, category.nameAr) : copy[lang].brand;
  const title = memeName(meme, lang, name);
  const text = copy[lang][visibleTitle(lang, meme) ? "meme" : "untitledMeme"];
  const description = fill(text.description, { title, name });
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
    title: fill(text.title, { title, name }),
    description,
    heading: title,
    image,
    ogType: "article",
    langs,
    links: [
      ...(category ? [{ href: withLang(categoryPath(category.id), lang), text: name }] : []),
      ...memeLinks(related, lang, () => name),
    ],
    jsonLd,
  };
}

export async function resolvePage(origin: string, lang: string, pathname: string): Promise<Page> {
  const plain = (key: "notFound" | "admin" | "searchEmpty"): Page => ({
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
  if (parts.length === 1 && (LEGAL_PAGES as readonly string[]).includes(section)) return legalPage(lang, section as LegalPage);
  // Search results are for people, not for search engines.
  if (parts.length === 1 && section === "search") return { ...plain("searchEmpty"), noindex: true };
  if (section === "template" && parts.length === 2) return templatePage(origin, lang, id) ?? notFound;
  if (section === "memes" && (parts.length === 2 || parts.length === 3)) {
    return (await categoryPage(origin, lang, id, subId)) ?? notFound;
  }
  if (section === "meme" && parts.length === 2) return (await memePage(origin, lang, id)) ?? notFound;
  return notFound;
}
