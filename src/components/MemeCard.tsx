import { useState } from "react";
import { Link } from "react-router-dom";
import { Download, Play, Heart } from "lucide-react";
import { useMemeActions } from "@/hooks/use-meme-actions";
import { type Meme, getFileUrl } from "@/lib/api";
import { memePath } from "@/lib/seo";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

interface MemeCardProps {
  meme: Meme;
}

const TYPE_BADGE = {
  video: { emoji: "🎬", key: "card.video", tone: "bg-accent text-white" },
  gif: { emoji: "🎞️", key: "card.gif", tone: "bg-sky" },
  sticker: { emoji: "💬", key: "card.sticker", tone: "bg-mint" },
} as const;

const MemeCard = ({ meme }: MemeCardProps) => {
  const { t, formatNumber } = useI18n();
  const { title, shownTitle, fileUrl, liked, likes, downloads, toggleLike, actions } = useMemeActions(meme);
  const [isPlaying, setIsPlaying] = useState(false);
  // The small WebP preview when the server made one, else the original
  const preview = meme.thumbnail || meme.url;
  const badge = meme.type in TYPE_BADGE ? TYPE_BADGE[meme.type as keyof typeof TYPE_BADGE] : null;

  return (
    <article className="group overflow-hidden rounded-2xl border-2 border-ink bg-card shadow-brut transition-all duration-200 hover:-translate-y-1 hover:shadow-brut-lg">
      {/* Every card has the same square picture area and footer height, whatever the meme's shape or title. */}
      <div className="relative aspect-square overflow-hidden border-b-2 border-ink bg-secondary">
        {meme.type === "video" && isPlaying ? (
          <video src={fileUrl} className="h-full w-full bg-ink object-contain" controls autoPlay onEnded={() => setIsPlaying(false)} />
        ) : (
          <Link to={memePath(meme.id)} tabIndex={-1} className="block h-full">
            {meme.type === "video" && !meme.thumbnail ? (
              <video src={fileUrl} muted playsInline preload="metadata" aria-label={title} className="h-full w-full object-contain" />
            ) : (
              <>
                {/* The whole meme stays visible, so no caption is cut off; a blurred copy fills the rest. */}
                {meme.type !== "sticker" && (
                  <img
                    src={getFileUrl(preview)}
                    alt=""
                    aria-hidden
                    loading="lazy"
                    className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl"
                  />
                )}
                <img
                  src={getFileUrl(preview)}
                  alt={title}
                  loading="lazy"
                  className={cn("relative h-full w-full object-contain", meme.type === "sticker" && "p-4")}
                />
              </>
            )}
          </Link>
        )}

        {meme.type === "video" && !isPlaying && (
          <button
            onClick={() => setIsPlaying(true)}
            className="absolute inset-0 flex items-center justify-center"
            aria-label={t("card.play")}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-ink bg-primary shadow-brut transition-transform group-hover:scale-110">
              <Play className="ms-1 h-6 w-6 fill-ink text-ink" />
            </span>
          </button>
        )}

        {badge && (
          <span
            className={cn(
              "absolute start-2 top-2 rounded-lg border-2 border-ink px-2 py-0.5 text-xs font-bold shadow-brut-sm",
              badge.tone,
            )}
          >
            {badge.emoji} {t(badge.key)}
          </span>
        )}

        {!(meme.type === "video" && isPlaying) && (
          <div className="absolute inset-x-2 bottom-2 flex items-center gap-1.5 opacity-100 transition-all duration-200 sm:translate-y-2 sm:opacity-0 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
            {actions.map(({ icon: Icon, label, onClick }) => (
              <button
                key={label}
                onClick={onClick}
                title={label}
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-ink bg-card shadow-brut-sm transition-colors hover:bg-primary"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex h-[5.5rem] items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <h3 className={shownTitle ? "mb-1 line-clamp-2 text-sm font-bold [overflow-wrap:anywhere]" : "sr-only"} title={shownTitle || undefined}>
            <Link to={memePath(meme.id)} className="hover:underline">
              {title}
            </Link>
          </h3>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Download className="h-3 w-3" /> {formatNumber(downloads)}
          </p>
        </div>
        <button
          onClick={toggleLike}
          aria-pressed={liked}
          aria-label={t("card.like")}
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-full border-2 border-ink px-2.5 py-1 text-xs font-bold transition-colors",
            liked ? "bg-accent text-white" : "bg-card hover:bg-accent/15",
          )}
        >
          <Heart className={cn("h-3.5 w-3.5", liked && "fill-current")} />
          {formatNumber(likes)}
        </button>
      </div>
    </article>
  );
};

export default MemeCard;
