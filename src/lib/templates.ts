import data from "../../shared/templates.json";
import type { Lang } from "@/i18n/translations";

export interface TemplateCaption {
  /** Percent of the picture's width and height */
  x: number;
  y: number;
  fontSize?: number;
  color?: string;
  strokeWidth?: number;
}

export interface MemeTemplate {
  id: string;
  name: string;
  nameAr: string;
  category: "classic" | "modern";
  keywords: string[];
  /** Where the picture came from */
  source: string;
  /** What the site loads: a local copy once scripts/fetch-templates.mjs has run */
  image: string;
  captions: TemplateCaption[];
}

/** The generator's templates (shared/templates.json, also read by the server). */
export const memeTemplates = data.templates as MemeTemplate[];

export const findTemplate = (id: string | null | undefined) => memeTemplates.find((t) => t.id === id);

export const templateName = (template: MemeTemplate, lang: Lang) =>
  lang === "ar" && template.nameAr ? template.nameAr : template.name;

const normalize = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").trim();

/** Templates whose name or keywords match every word of the query. */
export function searchTemplates(query: string): MemeTemplate[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return memeTemplates.filter((template) => {
    const haystack = normalize([template.id.replace(/-/g, " "), template.name, template.nameAr, ...template.keywords].join(" "));
    return words.every((word) => haystack.includes(word));
  });
}
