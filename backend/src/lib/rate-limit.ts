import type { Request, RequestHandler } from "express";

/** The visitor's address. Nginx passes it on; see "trust proxy" in server.ts. */
export const clientIp = (req: Request) => (req.ip ?? "").replace(/^::ffff:/i, "");

/**
 * Allows `max` requests per address in each `windowMs`, then answers 429.
 * Kept in memory: enough for one server process.
 */
export function rateLimit(max: number, windowMs: number): RequestHandler {
  let hits = new Map<string, number>();
  setInterval(() => {
    hits = new Map();
  }, windowMs).unref();

  return (req, res, next) => {
    const ip = clientIp(req);
    const count = (hits.get(ip) ?? 0) + 1;
    hits.set(ip, count);
    if (count > max) {
      res.set("Retry-After", String(Math.ceil(windowMs / 1000)));
      return res.status(429).json({ error: "Too many requests" });
    }
    next();
  };
}
