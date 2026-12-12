import { API_BASE_URL } from "./api";

/** Must match PUBLIC_ACTIONS in backend/src/activity/store.ts. */
export type VisitorAction =
  | "page_view"
  | "search"
  | "like"
  | "download"
  | "share"
  | "copy_link"
  | "whatsapp"
  | "language"
  | "use_template"
  | "open_photo"
  | "create_meme"
  | "create_sticker";

const STORAGE_KEY = "meme_maker_visitor";
const CHOICE_KEY = "meme_maker_tracking";

/** "on", "off" (the visitor asked not to be logged) or null (hasn't chosen yet). */
export function getTrackingChoice(): "on" | "off" | null {
  try {
    const value = localStorage.getItem(CHOICE_KEY);
    return value === "on" || value === "off" ? value : null;
  } catch {
    return null;
  }
}

export function setTrackingChoice(choice: "on" | "off") {
  try {
    localStorage.setItem(CHOICE_KEY, choice);
  } catch {
    // storage blocked: the notice comes back next visit
  }
}
let visitorId: string | undefined;

function randomId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // randomUUID is missing on plain http pages
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`;
}

/** A random ID kept in this browser, so one person's visits can be told apart from another's. */
export function getVisitorId() {
  if (visitorId) return visitorId;
  try {
    visitorId = localStorage.getItem(STORAGE_KEY) ?? undefined;
    if (!visitorId) {
      visitorId = randomId();
      localStorage.setItem(STORAGE_KEY, visitorId);
    }
  } catch {
    visitorId ??= randomId(); // storage blocked: lasts until the page is closed
  }
  return visitorId;
}

/** Reports an action to the visitor log. Never throws and never delays the visitor. */
export function track(action: VisitorAction, detail?: string, extra?: { referrer?: string; lang?: string }) {
  if (getTrackingChoice() === "off") return;
  fetch(`${API_BASE_URL}/activity`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    keepalive: true, // still sent if the visitor leaves the page
    body: JSON.stringify({
      action,
      visitorId: getVisitorId(),
      path: window.location.pathname.slice(0, 300),
      detail: detail?.slice(0, 200),
      lang: document.documentElement.lang || undefined,
      ...extra,
    }),
  }).catch(() => undefined);
}
