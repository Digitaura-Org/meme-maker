import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useI18n } from "@/i18n/I18nProvider";
import { track } from "@/lib/activity";

/** The site that sent the visitor here, or undefined when they came directly. */
function externalReferrer() {
  try {
    const { host } = new URL(document.referrer);
    return host && host !== window.location.host ? host.slice(0, 200) : undefined;
  } catch {
    return undefined;
  }
}

/** Reports each public page a visitor opens. Admin pages are left out. */
const PageViews = () => {
  const { pathname } = useLocation();
  const { lang } = useI18n();
  const langRef = useRef(lang);
  langRef.current = lang;
  const firstPage = useRef(true);

  useEffect(() => {
    const referrer = firstPage.current ? externalReferrer() : undefined;
    firstPage.current = false;
    if (/^\/admin(\/|$)/.test(pathname)) return;
    track("page_view", undefined, { referrer, lang: langRef.current });
  }, [pathname]);

  return null;
};

export default PageViews;
