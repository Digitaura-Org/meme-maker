import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useI18n } from "@/i18n/I18nProvider";

const Footer = () => {
  const { t } = useI18n();
  const linkClass = "font-medium text-background/70 transition-colors hover:text-primary";

  return (
    <footer className="mt-16 border-t-2 border-ink bg-ink text-background">
      <div className="container mx-auto px-4 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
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
              <li><a href="/#feed" className={linkClass}>{t("footer.trending")}</a></li>
              <li><Link to="/generator" className={linkClass}>{t("footer.generator")}</Link></li>
              <li><Link to="/stickers" className={linkClass}>{t("footer.stickerMaker")}</Link></li>
              <li><Link to="/admin" className={linkClass}>{t("footer.uploadMeme")}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-widest text-primary">{t("footer.popular")}</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/generator" className={linkClass}>{t("footer.classic")}</Link></li>
              <li><a href="/#feed" className={linkClass}>{t("footer.reactions")}</a></li>
              <li><Link to="/stickers" className={linkClass}>{t("footer.stickers")}</Link></li>
              <li><a href="/#feed" className={linkClass}>{t("footer.videos")}</a></li>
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
