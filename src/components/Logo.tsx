import { Laugh } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nProvider";

const Logo = () => {
  const { t } = useI18n();
  return (
    <Link to="/" className="group flex shrink-0 items-center gap-2.5">
      <span className="flex h-10 w-10 -rotate-6 items-center justify-center rounded-xl border-2 border-ink bg-primary shadow-brut-sm transition-transform group-hover:rotate-6">
        <Laugh className="h-5 w-5 text-ink" strokeWidth={2.5} />
      </span>
      <span className="leading-none">
        <span className="block font-display text-lg font-extrabold tracking-tight">{t("brand.name")}</span>
        <span className="mt-1 block text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          {t("brand.tagline")}
        </span>
      </span>
    </Link>
  );
};

export default Logo;
