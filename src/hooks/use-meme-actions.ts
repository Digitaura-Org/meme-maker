import { useState } from "react";
import { Copy, Download, MessageCircle, Send, Share2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { track } from "@/lib/activity";
import { getFileUrl, memesApi, type Meme } from "@/lib/api";
import { memePath, pageUrl, untitledName, visibleTitle } from "@/lib/seo";
import { useCategories } from "@/hooks/use-categories";

const LIKED_KEY = "meme_maker_liked";

/** IDs of memes this browser has liked, so the heart stays filled on the next visit. */
function likedIds(): string[] {
  try {
    return JSON.parse(localStorage.getItem(LIKED_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function rememberLike(id: string, liked: boolean) {
  try {
    const ids = likedIds().filter((x) => x !== id);
    if (liked) ids.push(id);
    localStorage.setItem(LIKED_KEY, JSON.stringify(ids.slice(-500)));
  } catch {
    // storage blocked: the like still counts on the server
  }
}

/** File extension for a download, from the stored file name. */
function extensionOf(meme: Meme) {
  const ext = meme.url.split("?")[0].split(".").pop()?.toLowerCase();
  if (ext === "jfif" || ext === "jpeg") return "jpg";
  if (ext && /^[a-z0-9]{2,4}$/.test(ext)) return ext;
  return meme.type === "video" ? "mp4" : meme.type === "gif" ? "gif" : "jpg";
}

/** Like, download and share behaviour for one meme. */
export function useMemeActions(meme: Meme) {
  const { t, lang, localized } = useI18n();
  const [liked, setLiked] = useState(() => likedIds().includes(meme.id));
  const [likes, setLikes] = useState(meme.likes);
  const [downloads, setDownloads] = useState(meme.downloads);

  const { data: categories } = useCategories();
  const category = categories?.find((c) => c.id === meme.category_id);
  /** What the page may show; "" when the meme has no title or hides it */
  const shownTitle = visibleTitle(lang, meme);
  /** Never empty: for alt text, the browser tab and shared links */
  const title = shownTitle || untitledName(lang, category && localized(category.name, category.nameAr));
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
      a.download = `${(shownTitle && (meme.title || meme.titleAr)).replace(/[\\/:*?"<>|]+/g, " ").trim() || "meme"}.${extensionOf(meme)}`;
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
    const next = !liked;
    setLiked(next);
    rememberLike(meme.id, next);
    try {
      const updatedMeme = await memesApi.like(meme.id, !next);
      setLikes(updatedMeme.likes);
      if (next) track("like", meme.id);
    } catch (error) {
      console.error("Like error:", error);
      setLiked(!next);
      rememberLike(meme.id, !next);
    }
  };

  const shareText = encodeURIComponent(title);
  const shareLink = encodeURIComponent(shareUrl);
  const openShare = (url: string) => {
    track("share", meme.id);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  /** The share row on the meme page (WhatsApp already has its own button). */
  const shareTargets = [
    { name: "Telegram", icon: Send, onClick: () => openShare(`https://t.me/share/url?url=${shareLink}&text=${shareText}`) },
    { name: "X", icon: Share2, onClick: () => openShare(`https://twitter.com/intent/tweet?url=${shareLink}&text=${shareText}`) },
    { name: "Facebook", icon: Share2, onClick: () => openShare(`https://www.facebook.com/sharer/sharer.php?u=${shareLink}`) },
  ];

  const actions = [
    { icon: Download, label: t("card.download"), onClick: download },
    { icon: Share2, label: t("card.share"), onClick: share },
    { icon: Copy, label: t("card.copyLink"), onClick: copyLink },
    { icon: MessageCircle, label: t("card.whatsapp"), onClick: shareWhatsApp },
  ];

  return { title, shownTitle, fileUrl, liked, likes, downloads, toggleLike, actions, shareTargets };
}
