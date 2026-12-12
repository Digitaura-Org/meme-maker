import { Link } from "react-router-dom";
import { Check, Sticker } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";

/** Puts the sticker maker, the site's strongest tool, in front of people on the home page. */
const StickerPromo = () => {
  const { t } = useI18n();
  const points = [t("promo.point1"), t("promo.point2"), t("promo.point3")];

  return (
    <section className="container mx-auto px-4 pt-10">
      <div className="brut grid items-center gap-8 overflow-hidden bg-mint p-6 md:grid-cols-[1.4fr_1fr] md:p-10">
        <div>
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-card px-3 py-1 text-sm font-bold shadow-brut-sm">
            <Sticker className="h-4 w-4" />
            {t("promo.badge")}
          </span>
          <h2 className="mb-3 text-3xl font-extrabold tracking-tight md:text-4xl">{t("promo.title")}</h2>
          <p className="mb-5 max-w-xl text-foreground/80">{t("promo.text")}</p>
          <ul className="mb-6 space-y-1.5">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-2 font-semibold">
                <Check className="h-4 w-4 shrink-0" />
                {point}
              </li>
            ))}
          </ul>
          <Button variant="gold" size="lg" asChild>
            <Link to="/stickers">
              <Sticker />
              {t("promo.cta")}
            </Link>
          </Button>
        </div>
        <div className="relative mx-auto hidden h-56 w-56 md:block" aria-hidden="true">
          <div className="absolute inset-0 rotate-6 rounded-full border-[6px] border-white bg-primary shadow-brut-lg" />
          <div className="absolute inset-0 flex items-center justify-center text-8xl">😂</div>
        </div>
      </div>
    </section>
  );
};

export default StickerPromo;
