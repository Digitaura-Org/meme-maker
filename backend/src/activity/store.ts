import type { Request } from "express";
import type { RowDataPacket } from "mysql2";
import pool from "../db/mysql.js";
import { isBot, parseDevice } from "./device.js";
import { locate } from "./location.js";

/** Actions the public site may report. Admin sign-ins are recorded by the server only. */
export const PUBLIC_ACTIONS = [
  "page_view",
  "search",
  "like",
  "download",
  "share",
  "copy_link",
  "whatsapp",
  "language",
  "use_template",
  "open_photo",
  "create_meme",
  "create_sticker",
] as const;

export type Action = (typeof PUBLIC_ACTIONS)[number] | "admin_login" | "admin_login_failed";

export interface ActivityInput {
  action: Action;
  visitorId?: string;
  path: string;
  detail?: string;
  referrer?: string;
  lang?: string;
}

export interface ActivityFilters {
  from?: number;
  action?: string;
  country?: string;
  visitor?: string;
  search?: string;
  limit: number;
  offset: number;
}

// Generous, because many phones on one mobile network share an address.
const MAX_PER_MINUTE = 120;
let recentByIp = new Map<string, number>();
setInterval(() => {
  recentByIp = new Map();
}, 60_000).unref();

/** The visitor's address. Nginx passes it on; see "trust proxy" in server.ts. */
const clientIp = (req: Request) => (req.ip ?? "").replace(/^::ffff:/i, "");

/** Saves one action. Bots, and addresses sending far too many, are ignored. */
export async function recordActivity(req: Request, input: ActivityInput) {
  const ip = clientIp(req);
  const ua = req.get("user-agent") ?? "";
  // Failed sign-ins are kept even from scripts: those are the ones worth seeing.
  if (isBot(ua) && !input.action.startsWith("admin_")) return;

  const recent = (recentByIp.get(ip) ?? 0) + 1;
  recentByIp.set(ip, recent);
  if (recent > MAX_PER_MINUTE) return;

  const { country, region, city } = await locate(ip);
  const { browser, os, device } = parseDevice(ua);
  await pool.query("INSERT INTO visitor_events SET ?", {
    visitor_id: input.visitorId ?? `ip:${ip}`,
    ip,
    country,
    region,
    city,
    action: input.action,
    path: input.path,
    detail: input.detail || null,
    referrer: input.referrer || null,
    lang: input.lang || null,
    browser,
    os,
    device,
  });
}

const COLUMNS = `e.id, e.visitor_id AS visitorId, e.ip, e.country, e.region, e.city, e.action, e.path, e.detail,
  e.referrer, e.lang, e.browser, e.os, e.device, UNIX_TIMESTAMP(e.created_at) * 1000 AS time`;

function where({ from, action, country, visitor, search }: Partial<ActivityFilters>) {
  const conditions = ["1 = 1"];
  const values: unknown[] = [];
  const add = (sql: string, ...params: unknown[]) => {
    conditions.push(sql);
    values.push(...params);
  };
  if (from) add("e.created_at >= FROM_UNIXTIME(?)", Math.floor(from / 1000));
  if (action) add("e.action = ?", action);
  if (country) add("e.country = ?", country);
  if (visitor) add("e.visitor_id = ?", visitor);
  if (search) {
    const like = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    add("(e.ip LIKE ? OR e.city LIKE ? OR e.region LIKE ? OR e.path LIKE ? OR e.detail LIKE ?)", like, like, like, like, like);
  }
  return { sql: conditions.join(" AND "), values };
}

async function rows(sql: string, values: unknown[]) {
  const [result] = await pool.query<RowDataPacket[]>(sql, values);
  return result;
}

export async function listEvents(filters: ActivityFilters) {
  const { sql, values } = where(filters);
  const [items, [count]] = await Promise.all([
    rows(`SELECT ${COLUMNS} FROM visitor_events e WHERE ${sql} ORDER BY e.id DESC LIMIT ? OFFSET ?`, [
      ...values,
      filters.limit,
      filters.offset,
    ]),
    rows(`SELECT COUNT(*) AS total FROM visitor_events e WHERE ${sql}`, values),
  ]);
  return { items, total: count.total };
}

/** One row per visitor: their latest action, plus when they first came and how much they did. */
export async function listVisitors(filters: ActivityFilters) {
  const { sql, values } = where(filters);
  const [items, [count]] = await Promise.all([
    rows(
      `SELECT ${COLUMNS}, g.events, g.firstSeen
       FROM (
         SELECT e.visitor_id, MAX(e.id) AS last_id, COUNT(*) AS events, UNIX_TIMESTAMP(MIN(e.created_at)) * 1000 AS firstSeen
         FROM visitor_events e WHERE ${sql}
         GROUP BY e.visitor_id ORDER BY last_id DESC LIMIT ? OFFSET ?
       ) g
       JOIN visitor_events e ON e.id = g.last_id
       ORDER BY e.id DESC`,
      [...values, filters.limit, filters.offset],
    ),
    rows(`SELECT COUNT(DISTINCT e.visitor_id) AS total FROM visitor_events e WHERE ${sql}`, values),
  ]);
  return { items, total: count.total };
}

/** `tz` is the admin's offset from UTC in minutes, so days match their calendar. */
export async function summarize(from: number, tz: number) {
  const base = where({ from });
  const sql = `${base.sql} AND e.action NOT IN ('admin_login', 'admin_login_failed')`;
  const [[totals], [online], days, countries, pages] = await Promise.all([
    rows(
      `SELECT COUNT(DISTINCT e.visitor_id) AS visitors, COUNT(*) AS events, COUNT(IF(e.action = 'page_view', 1, NULL)) AS views
       FROM visitor_events e WHERE ${sql}`,
      base.values,
    ),
    rows(
      `SELECT COUNT(DISTINCT visitor_id) AS online FROM visitor_events
       WHERE created_at >= NOW() - INTERVAL 5 MINUTE AND action NOT IN ('admin_login', 'admin_login_failed')`,
      [],
    ),
    rows(
      `SELECT FLOOR((UNIX_TIMESTAMP(e.created_at) + ?) / 86400) AS day, COUNT(DISTINCT e.visitor_id) AS visitors
       FROM visitor_events e WHERE ${sql} GROUP BY day ORDER BY day`,
      [tz * 60, ...base.values],
    ),
    rows(
      `SELECT e.country, COUNT(DISTINCT e.visitor_id) AS visitors
       FROM visitor_events e WHERE ${sql} AND e.country IS NOT NULL GROUP BY e.country ORDER BY visitors DESC, e.country`,
      base.values,
    ),
    rows(
      `SELECT e.path, COUNT(*) AS views
       FROM visitor_events e WHERE ${sql} AND e.action = 'page_view' GROUP BY e.path ORDER BY views DESC, e.path LIMIT 6`,
      base.values,
    ),
  ]);
  return { ...totals, ...online, days, countries, pages };
}

export async function deleteVisitor(visitorId: string) {
  await pool.query("DELETE FROM visitor_events WHERE visitor_id = ?", [visitorId]);
}

/** Removes entries older than VISITOR_LOG_DAYS (90 unless set), now and once a day. */
export function startActivityCleanup() {
  const days = Math.max(1, Number(process.env.VISITOR_LOG_DAYS) || 90);
  const clean = () =>
    pool
      .query("DELETE FROM visitor_events WHERE created_at < NOW() - INTERVAL ? DAY", [days])
      .catch((error) => console.error("Failed to clean visitor log:", error));
  void clean();
  setInterval(clean, 24 * 60 * 60 * 1000).unref();
}
