import express from "express";
import db from "../db/database.js";
import { CreateCategoryDto, UpdateCategoryDto, CreateSubcategoryDto, UpdateSubcategoryDto } from "../types/index.js";
import { authenticateToken, isAdmin } from "../middleware/auth.js";
import { slugify } from "../lib/slug.js";
import { SITE_LANGS, parseAudience } from "../lib/audience.js";

const router = express.Router();

// Get all categories with their subcategories. The site sends lang, so memes are counted in it;
// admins leave it out and also get hidden categories.
router.get("/", async (req, res) => {
  try {
    console.log("GET /api/categories - Fetching categories");
    const lang = SITE_LANGS.find((l) => l === req.query.lang);
    const categories = await db.getCategories(isAdmin(req) && !lang ? undefined : { lang });
    console.log(`Found ${categories.length} categories`);
    res.json(categories);
  } catch (error: any) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ 
      error: "Failed to fetch categories",
      details: error?.message || "Unknown error"
    });
  }
});

// Get a single category by ID
router.get("/:id", async (req, res) => {
  try {
    const category = await db.getCategoryById(req.params.id);

    if (!category || (!category.visible && !isAdmin(req))) {
      return res.status(404).json({ error: "Category not found" });
    }
    if (!isAdmin(req)) category.subcategories = category.subcategories?.filter((s) => s.visible);

    res.json(category);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch category" });
  }
});

// Create a new category (requires auth)
router.post("/", authenticateToken, parseAudience, async (req, res) => {
  try {
    const data: CreateCategoryDto = { ...req.body, id: slugify(String(req.body?.id ?? "")) };

    if (!data.id || !data.name || !data.nameAr || !data.icon) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const category = await db.createCategory(data);
    res.status(201).json(category);
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY" || error.message?.includes("Duplicate")) {
      res.status(409).json({ error: "Category ID already exists" });
    } else {
      res.status(500).json({ error: "Failed to create category" });
    }
  }
});

// Update a category (requires auth)
router.put("/:id", authenticateToken, parseAudience, async (req, res) => {
  try {
    const data: UpdateCategoryDto = req.body;

    const category = await db.updateCategory(req.params.id, data);

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    res.json(category);
  } catch (error) {
    res.status(500).json({ error: "Failed to update category" });
  }
});

// Delete a category (requires auth)
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const deleted = await db.deleteCategory(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: "Category not found" });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete category" });
  }
});

// Subcategory routes
// Get all subcategories for a category
router.get("/:categoryId/subcategories", async (req, res) => {
  try {
    const subcategories = await db.getSubcategoriesByCategory(req.params.categoryId);
    res.json(isAdmin(req) ? subcategories : subcategories.filter((s) => s.visible));
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch subcategories" });
  }
});

// Create a subcategory (requires auth)
router.post("/:categoryId/subcategories", authenticateToken, parseAudience, async (req, res) => {
  try {
    const data: CreateSubcategoryDto = { ...req.body, id: slugify(String(req.body?.id ?? "")) };
    data.category_id = req.params.categoryId;

    if (!data.id || !data.name || !data.nameAr) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const subcategory = await db.createSubcategory(data);
    res.status(201).json(subcategory);
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY" || error.message?.includes("Duplicate")) {
      res.status(409).json({ error: "Subcategory ID already exists" });
    } else if (error.code === "ER_NO_REFERENCED_ROW_2") {
      res.status(404).json({ error: "Category not found" });
    } else {
      res.status(500).json({ error: "Failed to create subcategory" });
    }
  }
});

// Update a subcategory (requires auth)
router.put("/subcategories/:id", authenticateToken, parseAudience, async (req, res) => {
  try {
    const data: UpdateSubcategoryDto = req.body;

    const subcategory = await db.updateSubcategory(req.params.id, data);

    if (!subcategory) {
      return res.status(404).json({ error: "Subcategory not found" });
    }

    res.json(subcategory);
  } catch (error) {
    res.status(500).json({ error: "Failed to update subcategory" });
  }
});

// Delete a subcategory (requires auth)
router.delete("/subcategories/:id", authenticateToken, async (req, res) => {
  try {
    const deleted = await db.deleteSubcategory(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: "Subcategory not found" });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete subcategory" });
  }
});

export default router;
