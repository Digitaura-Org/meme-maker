/**
 * Serves the built frontend with per-page SEO tags, plus /sitemap.xml and /robots.txt.
 *
 * The site is a single-page app, so without this every URL returns the same HTML.
 * Link previews (WhatsApp, Facebook, X) and many crawlers don't run JavaScript:
 * they only see what is sent here.
 */
import express, { type Request } from "express";
import fs from "fs";
import path from "path";
import { DEFAULT_LANG, DIST, LANGS } from "./common.js";
import { renderHtml } from "./html.js";
import { resolvePage } from "./pages.js";
import { renderSitemap } from "./sitemap.js";

const router = express.Router();

function siteOrigin(req: Request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const proto = req.get("x-forwarded-proto")?.split(",")[0].trim() || req.protocol;
  return `${proto}://${req.get("host")}`;
}

router.get("/robots.txt", (req, res) => {
  // /admin is not disallowed on purpose: crawlers must be able to read its noindex tag.
  // /api must stay open too, because Google calls it when rendering pages.
  res.type("text/plain").send(`User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin(req)}/sitemap.xml\n`);
});

router.get("/sitemap.xml", async (req, res) => {
  try {
    const xml = await renderSitemap(siteOrigin(req));
    res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(xml);
  } catch (error) {
    console.error("Failed to build sitemap:", error);
    res.status(503).type("text/plain").send("Sitemap unavailable");
  }
});

// In production Nginx serves these files itself; this lets `npm start` run the whole site.
router.use(express.static(DIST, { index: false, redirect: false }));

router.get("*", async (req, res, next) => {
  if (/^\/(api|uploads)(\/|$)/.test(req.path)) return next();
  // A missing file such as /assets/old.js must not come back as an HTML page.
  if (req.path.startsWith("/assets/")) return res.status(404).type("text/plain").send("Not found");

  let template: string;
  try {
    template = await fs.promises.readFile(path.join(DIST, "index.html"), "utf8");
  } catch {
    return next(); // frontend not built (local development uses Vite)
  }

  const requested = String(req.query.lang ?? "");
  const lang = LANGS.includes(requested) ? requested : DEFAULT_LANG;
  const origin = siteOrigin(req);
  res.type("html").set("Cache-Control", "no-cache");
  try {
    const page = await resolvePage(origin, lang, req.path);
    res.status(page.status ?? 200).send(renderHtml(template, page, origin, lang));
  } catch (error) {
    // Database down: still send the app, with its default tags.
    console.error("Failed to render SEO tags:", error);
    res.send(template);
  }
});

export default router;
