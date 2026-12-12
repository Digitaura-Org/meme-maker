import { LANGS, absolute, copy, escapeHtml, withLang, type Page } from "./common.js";

function renderHead(page: Page, origin: string, lang: string) {
  const url = origin + withLang(page.path, lang);
  const image = page.image ? absolute(origin, page.image) : `${origin}/og-image.png`;
  const meta = (attr: "name" | "property", key: string, content: string) =>
    `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;

  const tags = [
    `<title>${escapeHtml(page.title)}</title>`,
    meta("name", "description", page.description),
    meta("name", "robots", page.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"),
    meta("property", "og:site_name", copy[lang].brand),
    meta("property", "og:type", page.ogType ?? "website"),
    meta("property", "og:title", page.title),
    meta("property", "og:description", page.description),
    meta("property", "og:url", url),
    meta("property", "og:image", image),
    ...(page.image ? [] : [meta("property", "og:image:width", "1200"), meta("property", "og:image:height", "630")]),
    meta("property", "og:image:alt", page.heading),
    meta("property", "og:locale", copy[lang].locale),
    ...LANGS.filter((l) => l !== lang).map((l) => meta("property", "og:locale:alternate", copy[l].locale)),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", page.title),
    meta("name", "twitter:description", page.description),
    meta("name", "twitter:image", image),
  ];
  // Ownership checks for Google Search Console and Bing Webmaster Tools (set in backend/.env)
  if (process.env.GOOGLE_SITE_VERIFICATION) tags.push(meta("name", "google-site-verification", process.env.GOOGLE_SITE_VERIFICATION));
  if (process.env.BING_SITE_VERIFICATION) tags.push(meta("name", "msvalidate.01", process.env.BING_SITE_VERIFICATION));
  if (page.status !== 404) tags.push(`<link rel="canonical" href="${escapeHtml(url)}" />`);
  if (!page.noindex) {
    for (const l of LANGS) {
      tags.push(`<link rel="alternate" hreflang="${l}" href="${escapeHtml(origin + withLang(page.path, l))}" />`);
    }
    tags.push(`<link rel="alternate" hreflang="x-default" href="${escapeHtml(origin + page.path)}" />`);
  }
  for (const data of page.jsonLd ?? []) {
    // "<" is escaped so a title can't close the script tag.
    tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`);
  }
  return tags.join("\n    ");
}

/** Plain content and links for crawlers that don't run JavaScript. */
function renderNoscript(page: Page, origin: string) {
  const links = (page.links ?? [])
    .map((l) => `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.text)}</a></li>`)
    .join("");
  const image = page.image
    ? `<img src="${escapeHtml(absolute(origin, page.image))}" alt="${escapeHtml(page.heading)}" />`
    : "";
  return `<noscript><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.description)}</p>${image}<ul>${links}</ul></noscript>`;
}

export function renderHtml(template: string, page: Page, origin: string, lang: string) {
  // Function replacers: titles may contain "$&", which String.replace would expand.
  return template
    .replace(/<html[^>]*>/, () => `<html lang="${lang}" dir="${copy[lang].dir}">`)
    .replace(/<!--seo:start-->[\s\S]*<!--seo:end-->/, () => renderHead(page, origin, lang))
    .replace('<div id="root"></div>', (root) => `${root}\n    ${renderNoscript(page, origin)}`);
}
