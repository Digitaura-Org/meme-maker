import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useCategories } from "@/hooks/use-categories";
import { useI18n } from "@/i18n/I18nProvider";
import { inLanguage } from "@/lib/audience";
import { categoryPath } from "@/lib/seo";

const Footer = () => {
  const { t, lang, localized } = useI18n();
  const { data: categories = [] } = useCategories();
  const linkClass = "font-medium text-background/70 transition-colors hover:text-primary";

  return (
    <footer className="mt-16 border-t-2 border-ink bg-ink text-background">
      <div className="container mx-auto px-4 py-14">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
          <div className="col-span-2">
            <div className="mb-4 [&_.text-muted-foreground]:text-background/60">
              <Logo />
            </div>
            <p className="max-w-md text-sm text-background/70">{t("footer.about")}</p>
            <div className="mt-6 [&_button]:border-background [&_button]:bg-ink [&_button]:text-background [&_button]:shadow-none">
              <LanguageSwitcher />
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-widest text-primary">{t("footer.explore")}</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/#feed" className={linkClass}>{t("footer.latest")}</Link></li>
              <li><Link to="/generator" className={linkClass}>{t("footer.generator")}</Link></li>
              <li><Link to="/template/drake" className={linkClass}>{t("footer.templates")}</Link></li>
              <li><Link to="/stickers" className={linkClass}>{t("footer.stickerMaker")}</Link></li>
              <li><Link to="/search" className={linkClass}>{t("nav.search")}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-widest text-primary">{t("admin.tabCategories")}</h3>
            <ul className="space-y-2.5 text-sm">
              {categories.filter((c) => c.memeCount && inLanguage(lang, c)).map((c) => (
                <li key={c.id}>
                  <Link to={categoryPath(c.id)} className={linkClass}>{localized(c.name, c.nameAr)}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-widest text-primary">{t("footer.info")}</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/about" className={linkClass}>{t("footer.aboutPage")}</Link></li>
              <li><Link to="/contact" className={linkClass}>{t("footer.contact")}</Link></li>
              <li><Link to="/privacy" className={linkClass}>{t("footer.privacy")}</Link></li>
              <li><Link to="/terms" className={linkClass}>{t("footer.terms")}</Link></li>
              <li><Link to="/dmca" className={linkClass}>{t("footer.dmca")}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-background/15 pt-8 sm:flex-row">
          <p className="flex items-center gap-1.5 text-sm text-background/70">
            {t("footer.madeFor")} <Heart className="h-4 w-4 fill-accent text-accent" />
          </p>
          <p className="text-sm text-background/50">{t("footer.rights", { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
