import express from "express";
import db from "../db/database.js";
import { CreateMemeTemplateDto, UpdateMemeTemplateDto } from "../types/index.js";
import { randomUUID } from "crypto";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

// Get all templates with optional filters
router.get("/", async (req, res) => {
  try {
    const { category, subcategory } = req.query;

    const templates = await db.getTemplates({
      category: category as string,
      subcategory: subcategory as string,
    });

    res.json(templates);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch templates" });
  }
});

// Get a single template by ID
router.get("/:id", async (req, res) => {
  try {
    const template = await db.getTemplateById(req.params.id);

    if (!template) {
      return res.status(404).json({ error: "Template not found" });
    }

    res.json(template);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch template" });
  }
});

// Create a new template (requires auth)
router.post("/", authenticateToken, async (req, res) => {
  try {
    const data: CreateMemeTemplateDto = req.body;

    if (!data.name || !data.nameAr || !data.image_url || !data.category_id) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const templateId = data.id || randomUUID();
    const template: any = {
      id: templateId,
      name: data.name,
      nameAr: data.nameAr,
      image_url: data.image_url,
      category_id: data.category_id,
      subcategory_id: data.subcategory_id && data.subcategory_id !== "none" ? data.subcategory_id : undefined,
    };

    const createdTemplate = await db.createTemplate(template);
    res.status(201).json(createdTemplate);
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY" || error.message?.includes("Duplicate")) {
      res.status(409).json({ error: "Template ID already exists" });
    } else if (error.code === "ER_NO_REFERENCED_ROW_2") {
      res.status(404).json({ error: "Category not found" });
    } else if (error.message?.includes("Subcategory")) {
      res.status(404).json({ error: error.message });
    } else {
      res.status(500).json({ error: "Failed to create template", details: error.message });
    }
  }
});

// Update a template (requires auth)
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const data: UpdateMemeTemplateDto = req.body;
    const updates: any = { ...data };
    
    if (updates.subcategory_id === "none") {
      updates.subcategory_id = undefined;
    }

    const template = await db.updateTemplate(req.params.id, updates);

    if (!template) {
      return res.status(404).json({ error: "Template not found" });
    }

    res.json(template);
  } catch (error: any) {
    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      res.status(404).json({ error: "Category or subcategory not found" });
    } else {
      res.status(500).json({ error: "Failed to update template", details: error.message });
    }
  }
});

// Delete a template (requires auth)
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const deleted = await db.deleteTemplate(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: "Template not found" });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete template" });
  }
});

export default router;

