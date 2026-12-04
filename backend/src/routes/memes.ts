import express from "express";
import db from "../db/database.js";
import { CreateMemeDto, UpdateMemeDto } from "../types/index.js";
import { randomUUID } from "crypto";
import { authenticateToken } from "../middleware/auth.js";
import { upload, getFileType, uploadDir } from "../middleware/upload.js";
import path from "path";

const router = express.Router();

// Get all memes with optional filters
router.get("/", async (req, res) => {
  try {
    console.log("GET /api/memes - Fetching memes");
    const { category, subcategory, search, limit, offset } = req.query;

    const memes = await db.getMemes({
      category: category as string,
      subcategory: subcategory as string,
      search: search as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });

    console.log(`Found ${memes.length} memes`);
    res.json(memes);
  } catch (error: any) {
    console.error("Error fetching memes:", error);
    res.status(500).json({ 
      error: "Failed to fetch memes",
      details: error?.message || "Unknown error"
    });
  }
});

// Get a single meme by ID
router.get("/:id", async (req, res) => {
  try {
    const meme = await db.getMemeById(req.params.id);

    if (!meme) {
      return res.status(404).json({ error: "Meme not found" });
    }

    res.json(meme);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch meme" });
  }
});

// Create a new meme (requires auth) - supports file upload or URL
router.post("/", authenticateToken, upload.single("file"), async (req, res) => {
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
      
      // For videos, we might want to generate a thumbnail later
      // For now, use the same file as thumbnail if it's an image/gif
      if (fileType === "image" || fileType === "gif") {
        thumbnail = fileUrl;
      }
    }

    if (!fileType || !data.title || !data.titleAr || !fileUrl || !data.category_id) {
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
      title: data.title,
      titleAr: data.titleAr,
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
router.put("/:id", authenticateToken, upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    const data = req.body;
    const updates: any = { ...data };

    // If file is uploaded, update URL and type
    if (file) {
      updates.url = `/uploads/${file.filename}`;
      updates.type = getFileType(file.mimetype);
      
      if (updates.type === "image" || updates.type === "gif") {
        updates.thumbnail = updates.url;
      }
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

    // Delete associated file if it's in uploads directory
    if (meme && meme.url.startsWith("/uploads/")) {
      const fs = await import("fs");
      const filePath = path.join(uploadDir, path.basename(meme.url));
      try {
        fs.unlinkSync(filePath);
      } catch (unlinkError) {
        console.error("Failed to delete file:", unlinkError);
      }
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete meme" });
  }
});

// Increment likes
router.post("/:id/like", async (req, res) => {
  try {
    const meme = await db.incrementLikes(req.params.id);

    if (!meme) {
      return res.status(404).json({ error: "Meme not found" });
    }

    res.json(meme);
  } catch (error) {
    res.status(500).json({ error: "Failed to like meme" });
  }
});

// Increment downloads
router.post("/:id/download", async (req, res) => {
  try {
    const meme = await db.incrementDownloads(req.params.id);

    if (!meme) {
      return res.status(404).json({ error: "Meme not found" });
    }

    res.json(meme);
  } catch (error) {
    res.status(500).json({ error: "Failed to increment download count" });
  }
});

export default router;
