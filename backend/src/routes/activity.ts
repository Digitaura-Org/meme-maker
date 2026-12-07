import express from "express";
import { z } from "zod";
import { authenticateToken } from "../middleware/auth.js";
import { PUBLIC_ACTIONS, deleteVisitor, listEvents, listVisitors, recordActivity, summarize } from "../activity/store.js";

const router = express.Router();

const eventSchema = z.object({
  action: z.enum(PUBLIC_ACTIONS),
  visitorId: z.string().uuid(),
  path: z.string().startsWith("/").max(300),
  detail: z.string().max(200).optional(),
  referrer: z.string().max(200).optional(),
  lang: z.string().max(5).optional(),
});

// Report one visitor action (public)
router.post("/", async (req, res) => {
  const event = eventSchema.safeParse(req.body);
  if (!event.success) return res.status(400).json({ error: "Invalid activity" });
  try {
    await recordActivity(req, event.data);
  } catch (error) {
    console.error("Failed to record activity:", error);
  }
  // Logging must never disturb the visitor, so a failure isn't reported to them.
  res.status(204).end();
});

// Everything below is for admins
router.use(authenticateToken, (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

const text = z.string().max(200).optional();
const listSchema = z.object({
  from: z.coerce.number().int().nonnegative().optional(),
  action: text,
  country: text,
  visitor: text,
  search: text,
  limit: z.coerce.number().int().min(1).max(200).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

const summarySchema = z.object({
  from: z.coerce.number().int().nonnegative().default(0),
  tz: z.coerce.number().int().min(-840).max(840).default(0),
});

/** Validates the query string, runs the query and answers with JSON. */
const answer =
  <T extends z.ZodTypeAny>(schema: T, query: (filters: z.output<T>) => Promise<unknown>): express.RequestHandler =>
  async (req, res) => {
    const filters = schema.safeParse(req.query);
    if (!filters.success) return res.status(400).json({ error: "Invalid filters" });
    try {
      res.json(await query(filters.data));
    } catch (error) {
      console.error("Failed to load visitor activity:", error);
      res.status(500).json({ error: "Failed to load visitor activity" });
    }
  };

router.get("/", answer(listSchema, listEvents));
router.get("/visitors", answer(listSchema, listVisitors));
router.get("/summary", answer(summarySchema, ({ from, tz }) => summarize(from, tz)));

router.delete("/visitors/:id", async (req, res) => {
  try {
    await deleteVisitor(req.params.id);
    res.status(204).end();
  } catch (error) {
    console.error("Failed to delete visitor:", error);
    res.status(500).json({ error: "Failed to delete visitor" });
  }
});

export default router;
