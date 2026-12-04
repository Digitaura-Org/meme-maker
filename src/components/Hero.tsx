import { Sparkles, Wand2, Share2, Globe2, Sticker, ArrowDown } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";

/** How the world laughs in text — shown in the ticker. */
const LAUGHS = ["LOL", "ههههههه", "JAJAJA", "MDR", "KKKKK", "wwwww", "ХАХАХА", "555555", "ㅋㅋㅋㅋ", "HAHAHA", "😂", "ROFL"];

const Hero = () => {
  const { t } = useI18n();

  const highlights = [
    { icon: Globe2, title: t("hero.browseTitle"), text: t("hero.browseText"), tone: "bg-sky" },
    { icon: Wand2, title: t("hero.createTitle"), text: t("hero.createText"), tone: "bg-primary" },
    { icon: Share2, title: t("hero.shareTitle"), text: t("hero.shareText"), tone: "bg-mint" },
  ];

  return (
    <section className="relative overflow-hidden">
      <div className="container relative mx-auto grid items-center gap-12 px-4 pb-14 pt-12 md:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pb-20">
        <div className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-card px-3.5 py-1.5 shadow-brut-sm">
            <Sparkles className="h-4 w-4 text-accent" />
            <span className="text-sm font-semibold">{t("hero.badge")}</span>
          </div>

          <h1 className="mb-6 text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            {t("hero.titleStart")} <span className="highlight-marker">{t("hero.titleHighlight")}</span>
            {t("hero.titleEnd") && <> {t("hero.titleEnd")}</>}
          </h1>

          <p className="mb-8 max-w-xl text-lg text-muted-foreground md:text-xl">{t("hero.subtitle")}</p>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button variant="gold" size="xl" asChild>
              <a href="#feed">
                {t("hero.ctaBrowse")}
                <ArrowDown />
              </a>
            </Button>
            <Button variant="pink" size="xl" asChild>
              <Link to="/generator">
                <Wand2 />
                {t("hero.ctaCreate")}
              </Link>
            </Button>
            <Button variant="outline" size="xl" asChild>
              <Link to="/stickers">
                <Sticker />
                {t("hero.ctaSticker")}
              </Link>
            </Button>
          </div>
        </div>

        {/* Collage */}
        <div className="relative mx-auto h-[340px] w-full max-w-[420px] sm:h-[400px]" aria-hidden="true">
          <div className="absolute inset-x-6 top-4 rotate-3 rounded-3xl border-2 border-ink bg-accent shadow-brut-lg sm:inset-x-10">
            <div className="h-[280px] sm:h-[330px]" />
          </div>
          <div className="absolute inset-x-2 top-0 -rotate-2 overflow-hidden rounded-3xl border-2 border-ink bg-card shadow-brut-lg sm:inset-x-6">
            <div className="relative flex h-[280px] flex-col items-center justify-between bg-[radial-gradient(circle_at_50%_55%,hsl(var(--primary))_0,hsl(var(--primary))_38%,hsl(var(--sky))_38.5%)] p-4 sm:h-[330px]">
              <p
                className="text-center text-2xl font-black uppercase leading-tight text-white sm:text-3xl"
                style={{ fontFamily: "Impact, 'Arial Black', Cairo, sans-serif", WebkitTextStroke: "1.5px #111", paintOrder: "stroke fill" }}
              >
                {t("hero.cardTop")}
              </p>
              <span className="animate-float text-[96px] leading-none drop-shadow-[4px_4px_0_rgba(0,0,0,0.85)] sm:text-[120px]">
                🐸
              </span>
              <p
                className="text-center text-2xl font-black uppercase leading-tight text-white sm:text-3xl"
                style={{ fontFamily: "Impact, 'Arial Black', Cairo, sans-serif", WebkitTextStroke: "1.5px #111", paintOrder: "stroke fill" }}
              >
                {t("hero.cardBottom")}
              </p>
            </div>
          </div>

          <span className="animate-wiggle absolute -top-3 end-0 rounded-2xl border-2 border-ink bg-mint px-3 py-1.5 font-display text-lg font-extrabold shadow-brut sm:-end-4">
            JAJAJA
          </span>
          <span className="absolute -start-2 top-1/2 -rotate-12 rounded-2xl border-2 border-ink bg-primary px-3 py-1.5 font-display text-lg font-extrabold shadow-brut sm:-start-6">
            ههههه
          </span>
          <span className="absolute -bottom-2 end-6 rotate-6 rounded-full border-2 border-ink bg-violet px-4 py-2 text-sm font-bold text-white shadow-brut">
            ✨ {t("hero.stickerNote")}
          </span>
        </div>
      </div>

      {/* Laugh ticker */}
      <div className="-rotate-1 overflow-hidden border-y-2 border-ink bg-ink py-3 text-background" aria-hidden="true">
        <div className="marquee-track flex w-max gap-10 whitespace-nowrap font-display text-2xl font-extrabold tracking-tight">
          {[...LAUGHS, ...LAUGHS].map((word, i) => (
            <span key={i} className="flex items-center gap-10">
              {word}
              <span className="text-primary">✦</span>
            </span>
          ))}
        </div>
      </div>

      <div className="container mx-auto grid gap-4 px-4 py-14 sm:grid-cols-3">
        {highlights.map((item, i) => (
          <div key={item.title} className="brut brut-hover p-6" style={{ transitionDelay: `${i * 30}ms` }}>
            <span className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink ${item.tone}`}>
              <item.icon className="h-5 w-5 text-ink" strokeWidth={2.5} />
            </span>
            <h2 className="mb-1 text-xl font-extrabold">{item.title}</h2>
            <p className="text-sm text-muted-foreground">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Hero;
