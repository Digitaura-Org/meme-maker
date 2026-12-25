import express from "express";
import db from "../db/database.js";
import { CreateMemeDto, UpdateMemeDto } from "../types/index.js";
import { randomUUID } from "crypto";
import { z } from "zod";
import { authenticateToken, isAdmin } from "../middleware/auth.js";
import { upload, getFileType } from "../middleware/upload.js";
import { makeThumbnail, removeUpload } from "../lib/media.js";
import { rateLimit } from "../lib/rate-limit.js";
import { SITE_LANGS, parseAudience } from "../lib/audience.js";

const router = express.Router();

const PAGE_SIZE = 30;
const MAX_PAGE = 100;

const listSchema = z.object({
  category: z.string().max(255).optional(),
  subcategory: z.string().max(255).optional(),
  search: z.string().max(100).optional(),
  sort: z.enum(["new", "top", "trending"]).optional(),
  lang: z.enum(SITE_LANGS).optional(),
  limit: z.coerce.number().int().min(1).optional(),
  offset: z.coerce.number().int().min(0).max(100_000).optional(),
});

// Get memes, a page at a time (limit and offset). The site sends lang and gets what visitors
// may see in it. Admins may ask for everything, hidden memes included, by leaving lang and limit out.
router.get("/", async (req, res) => {
  const query = listSchema.safeParse(req.query);
  if (!query.success) return res.status(400).json({ error: "Invalid filters" });
  const { limit, lang, ...filters } = query.data;
  try {
    const memes = await db.getMemes({
      ...filters,
      site: isAdmin(req) && !lang ? undefined : { lang },
      search: filters.search?.trim() || undefined,
      limit: isAdmin(req) && !limit ? undefined : Math.min(limit ?? PAGE_SIZE, MAX_PAGE),
    });
    res.json(memes);
  } catch (error: any) {
    console.error("Error fetching memes:", error);
    res.status(500).json({ error: "Failed to fetch memes" });
  }
});

// Get a single meme by ID
router.get("/:id", async (req, res) => {
  try {
    const meme = await (isAdmin(req) ? db.getMemeById(req.params.id) : db.getSiteMeme(req.params.id));

    if (!meme) {
      return res.status(404).json({ error: "Meme not found" });
    }

    res.json(meme);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch meme" });
  }
});

/** Uploads arrive as form data, where true and false are strings. */
const toBoolean = (value: unknown) => value === true || value === "true";

// Create a new meme (requires auth) - supports file upload or URL
router.post("/", authenticateToken, upload.single("file"), parseAudience, async (req, res) => {
  try {
    const file = req.file;
    const data = req.body;

    // Determine file type and URL
    let fileUrl = data.url;
    let fileType = data.type as "image" | "video" | "sticker" | "gif";
    let thumbnail = data.thumbnail;

    // If file is uploaded, use it
    if (file) {
      fileUrl = `/uploads/${file.filename}`;
      fileType = getFileType(file.mimetype);
      if (fileType !== "video") thumbnail = (await makeThumbnail(file.filename)) ?? fileUrl;
    }

    if (!fileType || !fileUrl || !data.category_id) {
      // Clean up uploaded file if validation fails
      if (file) {
        const fs = await import("fs");
        fs.unlinkSync(file.path);
      }
      return res.status(400).json({ error: "Missing required fields" });
    }

    const memeId = data.id || randomUUID();
    const meme: any = {
      id: memeId,
      type: fileType,
      title: data.title?.trim() || "",
      titleAr: data.titleAr?.trim() || "",
      showTitle: data.showTitle === undefined || toBoolean(data.showTitle),
      language: data.language,
      visible: data.visible,
      url: fileUrl,
      thumbnail: thumbnail || undefined,
      category_id: data.category_id,
      subcategory_id: data.subcategory_id && data.subcategory_id !== "none" ? data.subcategory_id : undefined,
      likes: parseInt(data.likes) || 0,
      downloads: parseInt(data.downloads) || 0,
    };

    const createdMeme = await db.createMeme(meme);
    res.status(201).json(createdMeme);
  } catch (error: any) {
    // Clean up uploaded file on error
    if (req.file) {
      const fs = await import("fs");
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error("Failed to delete uploaded file:", unlinkError);
      }
    }

    if (error.message === "Meme ID already exists") {
      res.status(409).json({ error: "Meme ID already exists" });
    } else if (error.message === "Category not found") {
      res.status(404).json({ error: "Category not found" });
    } else if (error.message.includes("Subcategory")) {
      res.status(404).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Failed to create meme", details: error.message });
    }
  }
});

// Update a meme (requires auth) - supports file upload
router.put("/:id", authenticateToken, upload.single("file"), parseAudience, async (req, res) => {
  try {
    const file = req.file;
    const data = req.body;
    const updates: any = { ...data };
    if (data.showTitle !== undefined) updates.showTitle = toBoolean(data.showTitle);

    // If file is uploaded, update URL and type
    if (file) {
      updates.url = `/uploads/${file.filename}`;
      updates.type = getFileType(file.mimetype);
      if (updates.type !== "video") updates.thumbnail = (await makeThumbnail(file.filename)) ?? updates.url;
    }

    // Clean up subcategory_id if it's "none"
    if (updates.subcategory_id === "none") {
      updates.subcategory_id = undefined;
    }

    const meme = await db.updateMeme(req.params.id, updates);

    if (!meme) {
      // Clean up uploaded file if meme not found
      if (file) {
        const fs = await import("fs");
        fs.unlinkSync(file.path);
      }
      return res.status(404).json({ error: "Meme not found" });
    }

    res.json(meme);
  } catch (error: any) {
    // Clean up uploaded file on error
    if (req.file) {
      const fs = await import("fs");
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error("Failed to delete uploaded file:", unlinkError);
      }
    }

    if (error.message === "Category not found" || error.message.includes("Subcategory")) {
      res.status(404).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Failed to update meme", details: error.message });
    }
  }
});

// Delete a meme (requires auth)
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    // Get meme first to delete associated file
    const meme = await db.getMemeById(req.params.id);
    
    const deleted = await db.deleteMeme(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: "Meme not found" });
    }

    // Delete its files if they were uploaded here
    removeUpload(meme?.url);
    if (meme?.thumbnail !== meme?.url) removeUpload(meme?.thumbnail);

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete meme" });
  }
});

// Likes and downloads count once per visitor (the random ID from src/lib/activity.ts),
// and each address gets a limited number per window, so the numbers can't be pumped.
const reactionSchema = z.object({ visitorId: z.string().uuid() });
const reactionLimit = rateLimit(60, 10 * 60_000);

const react =
  (action: (id: string, visitorId: string) => Promise<unknown>): express.RequestHandler =>
  async (req, res) => {
    const body = reactionSchema.safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "visitorId is required" });
    try {
      const meme = await action(req.params.id, body.data.visitorId);
      if (!meme) return res.status(404).json({ error: "Meme not found" });
      res.json(meme);
    } catch (error) {
      console.error("Failed to record reaction:", error);
      res.status(500).json({ error: "Failed to save" });
    }
  };

router.post("/:id/like", reactionLimit, react((id, visitor) => db.addReaction(id, "like", visitor)));
router.delete("/:id/like", reactionLimit, react((id, visitor) => db.removeLike(id, visitor)));
router.post("/:id/download", reactionLimit, react((id, visitor) => db.addReaction(id, "download", visitor)));

export default router;
