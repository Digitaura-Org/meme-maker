import { useState } from "react";
import { Copy, Download, MessageCircle, Share2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { track } from "@/lib/activity";
import { getFileUrl, memesApi, type Meme } from "@/lib/api";
import { memePath, pageUrl } from "@/lib/seo";

/** Like, download and share behaviour for one meme. */
export function useMemeActions(meme: Meme) {
  const { t, lang, localized } = useI18n();
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(meme.likes);
  const [downloads, setDownloads] = useState(meme.downloads);

  const title = localized(meme.title, meme.titleAr);
  const fileUrl = getFileUrl(meme.url);
  // Share the meme's page, not the bare file: chats then show its title and picture.
  const shareUrl = pageUrl(memePath(meme.id), lang);

  const download = async () => {
    track("download", meme.id);
    try {
      const updatedMeme = await memesApi.download(meme.id);
      setDownloads(updatedMeme.downloads);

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

  const copyLink = () => {
    track("copy_link", meme.id);
    navigator.clipboard.writeText(shareUrl);
    toast({ title: `${t("card.linkCopied")} 📋`, description: t("card.linkCopiedText") });
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: title, url: shareUrl });
        track("share", meme.id);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    copyLink();
  };

  const shareWhatsApp = () => {
    track("whatsapp", meme.id);
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} — ${shareUrl}`)}`, "_blank");
  };

  const toggleLike = async () => {
    if (liked) {
      setLiked(false);
      setLikes((n) => n - 1);
      return;
    }
    try {
      const updatedMeme = await memesApi.like(meme.id);
      setLikes(updatedMeme.likes);
      setLiked(true);
      track("like", meme.id);
    } catch (error) {
      console.error("Like error:", error);
    }
  };

  const actions = [
    { icon: Download, label: t("card.download"), onClick: download },
    { icon: Share2, label: t("card.share"), onClick: share },
    { icon: Copy, label: t("card.copyLink"), onClick: copyLink },
    { icon: MessageCircle, label: t("card.whatsapp"), onClick: shareWhatsApp },
  ];

  return { title, fileUrl, liked, likes, downloads, toggleLike, actions };
}
