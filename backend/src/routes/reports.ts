/** Copyright and abuse reports: anyone can send one, admins read and resolve them. */
import express from "express";
import { z } from "zod";
import pool from "../db/mysql.js";
import { authenticateToken } from "../middleware/auth.js";
import { clientIp, rateLimit } from "../lib/rate-limit.js";

const router = express.Router();

export const REPORT_REASONS = ["copyright", "offensive", "personal", "spam", "other"] as const;

const reportSchema = z.object({
  memeId: z.string().max(255).optional(),
  reason: z.enum(REPORT_REASONS),
  message: z.string().trim().max(2000).optional(),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  url: z.string().trim().max(500).optional(),
});

// Send a report (public). A few per hour per address is plenty for a real person.
router.post("/", rateLimit(10, 60 * 60_000), async (req, res) => {
  const report = reportSchema.safeParse(req.body);
  if (!report.success) return res.status(400).json({ error: "Invalid report" });
  const { memeId, reason, message, email, url } = report.data;
  try {
    await pool.query("INSERT INTO reports SET ?", {
      meme_id: memeId || null,
      reason,
      message: message || null,
      email: email || null,
      url: url || null,
      ip: clientIp(req),
    });
    res.status(201).json({ ok: true });
  } catch (error) {
    console.error("Failed to save report:", error);
    res.status(500).json({ error: "Failed to send report" });
  }
});

router.use(authenticateToken, (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// List reports, open ones first
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.meme_id AS memeId, r.reason, r.message, r.email, r.url, r.ip, r.status,
         UNIX_TIMESTAMP(r.created_at) * 1000 AS time, COALESCE(NULLIF(m.title, ''), NULLIF(m.titleAr, '')) AS memeTitle
       FROM reports r LEFT JOIN memes m ON m.id = r.meme_id
       ORDER BY r.status = 'open' DESC, r.created_at DESC LIMIT 500`,
    );
    res.json(rows);
  } catch (error) {
    console.error("Failed to load reports:", error);
    res.status(500).json({ error: "Failed to load reports" });
  }
});

router.put("/:id", async (req, res) => {
  const body = z.object({ status: z.enum(["open", "resolved"]) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid status" });
  try {
    await pool.query("UPDATE reports SET status = ? WHERE id = ?", [body.data.status, req.params.id]);
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: "Failed to update report" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM reports WHERE id = ?", [req.params.id]);
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete report" });
  }
});

export default router;
