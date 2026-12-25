/** Which language a meme, category or subcategory appears in. Matches backend/src/lib/audience.ts. */
import { LANGUAGES, type Lang } from "@/i18n/translations";

export interface Audience {
  /** The one language it appears in, or "all" */
  language: Lang | "all";
  /** Whether the site shows it */
  visible: boolean;
}

type Item = Pick<Audience, "language"> | undefined;

/** Whether all of these appear in a language. A meme also follows its category and subcategory, so pass those too. */
export const inLanguage = (lang: Lang, ...items: Item[]) =>
  items.every((item) => !item?.language || item.language === "all" || item.language === lang);

/** The languages in which all of these appear; empty when their languages contradict. */
export const sharedLangs = (...items: Item[]): Lang[] =>
  LANGUAGES.map((l) => l.code).filter((lang) => inLanguage(lang, ...items));
