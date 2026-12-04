import { useState } from "react";
import { Download, Share2, Copy, Play, MessageCircle, Heart } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { memesApi, type Meme, getFileUrl } from "@/lib/api";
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
  const { t, localized, formatNumber } = useI18n();
  const [liked, setLiked] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLikes, setCurrentLikes] = useState(meme.likes);
  const [currentDownloads, setCurrentDownloads] = useState(meme.downloads);

  const title = localized(meme.title, meme.titleAr);
  const fileUrl = getFileUrl(meme.url);
  const badge = meme.type in TYPE_BADGE ? TYPE_BADGE[meme.type as keyof typeof TYPE_BADGE] : null;

  const handleDownload = async () => {
    try {
      const updatedMeme = await memesApi.download(meme.id);
      setCurrentDownloads(updatedMeme.downloads);

      const response = await fetch(fileUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const ext = meme.type === "video" ? "mp4" : meme.type === "gif" ? "gif" : "png";
      a.download = `${meme.title}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({ title: `${t("card.downloaded")} ✅`, description: t("card.downloadedText") });
    } catch (error) {
      console.error("Download error:", error);
      toast({ title: t("card.downloadStarted"), description: t("card.downloadStartedText") });
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(fileUrl);
    toast({ title: `${t("card.linkCopied")} 📋`, description: t("card.linkCopiedText") });
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: title, url: fileUrl });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    copyToClipboard();
  };

  const handleWhatsApp = () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} — ${fileUrl}`)}`, "_blank");
  };

  const toggleLike = async () => {
    if (liked) {
      setLiked(false);
      setCurrentLikes((n) => n - 1);
      return;
    }
    try {
      const updatedMeme = await memesApi.like(meme.id);
      setCurrentLikes(updatedMeme.likes);
      setLiked(true);
    } catch (error) {
      console.error("Like error:", error);
    }
  };

  const actions = [
    { icon: Download, label: t("card.download"), onClick: handleDownload },
    { icon: Share2, label: t("card.share"), onClick: handleShare },
    { icon: Copy, label: t("card.copyLink"), onClick: copyToClipboard },
    { icon: MessageCircle, label: t("card.whatsapp"), onClick: handleWhatsApp },
  ];

  return (
    <article className="group overflow-hidden rounded-2xl border-2 border-ink bg-card shadow-brut transition-all duration-200 hover:-translate-y-1 hover:shadow-brut-lg">
      <div className="relative overflow-hidden border-b-2 border-ink bg-secondary">
        {meme.type === "video" && isPlaying ? (
          <video src={fileUrl} className="block w-full" controls autoPlay onEnded={() => setIsPlaying(false)} />
        ) : (
          <img
            src={getFileUrl(meme.type === "video" ? meme.thumbnail || meme.url : meme.url)}
            alt={title}
            loading="lazy"
            className={cn("block min-h-[140px] w-full object-cover", meme.type === "sticker" && "object-contain p-4")}
          />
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

      <div className="flex items-start justify-between gap-2 p-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold">{title}</h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Download className="h-3 w-3" /> {formatNumber(currentDownloads)}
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
          {formatNumber(currentLikes)}
        </button>
      </div>
    </article>
  );
};

export default MemeCard;
