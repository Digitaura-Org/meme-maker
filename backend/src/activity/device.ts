/** Enough user-agent parsing for the visitor log; order matters (Edge and Opera also say "Chrome"). */
const BROWSERS: [RegExp, string][] = [
  [/FBAN|FBAV/, "Facebook app"],
  [/Instagram/, "Instagram app"],
  [/TikTok|musical_ly/i, "TikTok app"],
  [/Edg(e|A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/SamsungBrowser/, "Samsung Internet"],
  [/Firefox|FxiOS/, "Firefox"],
  [/Chrome|CriOS/, "Chrome"],
  [/Safari/, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/iPhone|iPod/, "iOS"],
  [/iPad/, "iPadOS"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/CrOS/, "ChromeOS"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/Linux/, "Linux"],
];

const match = (list: [RegExp, string][], ua: string) => list.find(([pattern]) => pattern.test(ua))?.[1] ?? null;

export function parseDevice(ua: string) {
  const device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))
    ? "tablet"
    : /Mobi|iPhone|iPod/.test(ua)
      ? "mobile"
      : "desktop";
  return { browser: match(BROWSERS, ua), os: match(SYSTEMS, ua), device };
}

export const isBot = (ua: string) =>
  !ua || /bot\b|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|headless|curl|wget|python-|node-fetch/i.test(ua);
