/**
 * URL-safe IDs for categories and subcategories: "Arabic Movies" -> "arabic-movies".
 * Letters from any script are kept, so Arabic IDs still work.
 */
export const slugify = (value: string) =>
  value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
