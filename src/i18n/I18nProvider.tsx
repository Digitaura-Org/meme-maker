import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { DirectionProvider } from "@radix-ui/react-direction";
import { track } from "@/lib/activity";
import { LANGUAGES, dictionaries, type Lang, type TranslationKey } from "./translations";

const STORAGE_KEY = "meme_maker_lang";

type Vars = Record<string, string | number>;

interface I18nContextValue {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey, vars?: Vars) => string;
  /** Pick the Arabic field when the site is in Arabic and the record has one. */
  localized: (name: string, nameAr?: string | null) => string;
  formatNumber: (value: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function isLang(value: unknown): value is Lang {
  return LANGUAGES.some((l) => l.code === value);
}

function detectLanguage(): Lang {
  if (typeof window === "undefined") return "en";
  const fromUrl = new URLSearchParams(window.location.search).get("lang");
  if (isLang(fromUrl)) {
    window.localStorage.setItem(STORAGE_KEY, fromUrl);
    return fromUrl;
  }
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (isLang(stored)) return stored;
  for (const candidate of navigator.languages ?? [navigator.language]) {
    const base = candidate?.toLowerCase().split("-")[0];
    if (isLang(base)) return base;
  }
  return "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLanguage);
  const [params, setParams] = useSearchParams();
  const dir = LANGUAGES.find((l) => l.code === lang)?.dir ?? "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLang = useCallback((next: Lang) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    setLangState(next);
    if (!window.location.pathname.startsWith("/admin")) track("language", next, { lang: next });
    // Otherwise a reload of a ?lang= link would undo the visitor's choice.
    if (params.has("lang")) {
      const updated = new URLSearchParams(params);
      updated.set("lang", next);
      setParams(updated, { replace: true });
    }
  }, [params, setParams]);

  const value = useMemo<I18nContextValue>(() => {
    const dict = dictionaries[lang];
    const numberFormat = new Intl.NumberFormat(lang === "ar" ? "ar-EG" : lang, { notation: "compact" });
    return {
      lang,
      dir,
      setLang,
      t: (key, vars) => {
        let text = dict[key] ?? dictionaries.en[key] ?? key;
        if (vars) {
          for (const [name, val] of Object.entries(vars)) {
            text = text.split(`{${name}}`).join(String(val));
          }
        }
        return text;
      },
      localized: (name, nameAr) => (lang === "ar" && nameAr?.trim() ? nameAr : name),
      formatNumber: (value) => numberFormat.format(value),
    };
  }, [lang, dir, setLang]);

  return (
    <I18nContext.Provider value={value}>
      <DirectionProvider dir={dir}>{children}</DirectionProvider>
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
