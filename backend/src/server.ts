import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import categoriesRouter from "./routes/categories.js";
import memesRouter from "./routes/memes.js";
import templatesRouter from "./routes/templates.js";
import authRouter from "./routes/auth.js";
import activityRouter from "./routes/activity.js";
import reportsRouter from "./routes/reports.js";
import { backfillMedia } from "./lib/media.js";
import { startActivityCleanup } from "./activity/store.js";
import seoRouter from "./seo/index.js";
import { initializeDatabase } from "./db/mysql.js";
import db from "./db/database.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env before reading PORT (PM2 cwd is backend/)
dotenv.config({ path: path.join(__dirname, "../.env") });

const app = express();
const PORT = Number(process.env.PORT) || 3017;

// Nginx on this machine passes the visitor's real address in X-Forwarded-For.
// Only trusting local proxies means visitors can't fake it.
app.set("trust proxy", "loopback");

// The site and its API share one address, so other sites get no CORS access.
// Add extra origins (comma separated) in CORS_ORIGINS; local Vite is allowed outside production.
const allowedOrigins = new Set(
  [
    process.env.SITE_URL,
    ...(process.env.CORS_ORIGINS ?? "").split(","),
    ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:8080", "http://localhost:5173"]),
  ]
    .map((origin) => origin?.trim().replace(/\/+$/, ""))
    .filter(Boolean) as string[],
);
app.use(cors({ origin: (origin, done) => done(null, !origin || allowedOrigins.has(origin)) }));

// No other site may frame these pages (clickjacking), and browsers mustn't guess file types.
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  next();
});

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "../uploads"), {
  maxAge: "30d", // file names are unique, so a file never changes
  setHeaders: (res, file) => {
    // Express doesn't know .jfif (JPEG), and link previews ignore files without an image type
    if (/\.jfif$/i.test(file)) res.setHeader("Content-Type", "image/jpeg");
  },
}));

// Public pages with SEO tags, sitemap.xml and robots.txt (skips /api and /uploads)
app.use(seoRouter);

// Request logging (headers are left out: they carry the admin token)
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Auth routes (public)
app.use("/api/auth", authRouter);

// Public routes (GET only)
app.use("/api/categories", categoriesRouter);
app.use("/api/memes", memesRouter);
app.use("/api/templates", templatesRouter);
app.use("/api/activity", activityRouter); // POST is public, the rest needs the admin token
app.use("/api/reports", reportsRouter); // POST is public, the rest needs the admin token

// Unknown API routes: a plain 404, without listing the routes that do exist
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Initialize database with sample data if empty
async function initializeSampleData() {
  const categories = await db.getCategories();
  
  if (categories.length === 0) {
    console.log("Initializing sample data...");
    
    // Insert sample categories (skip "all" as it's a special filter)
    const sampleCategories = [
      { id: "classic", name: "Classic", nameAr: "كلاسيك", icon: "🖼️" },
      { id: "reactions", name: "Reactions", nameAr: "ردود أفعال", icon: "😂" },
      { id: "whatsapp", name: "Stickers", nameAr: "ستيكرات", icon: "💬" },
      { id: "videos", name: "Videos", nameAr: "فيديوهات", icon: "🎬" },
      { id: "sports", name: "Sports", nameAr: "رياضة", icon: "⚽" },
      { id: "trending", name: "Trending", nameAr: "الأكثر رواجًا", icon: "📈" },
    ];

    for (const cat of sampleCategories) {
      try {
        await db.createCategory(cat);
      } catch (error) {
        // Category might already exist
      }
    }

    // Insert sample subcategories
    const subcategories = [
      { id: "drake", category_id: "classic", name: "Drake", nameAr: "دريك" },
      { id: "distracted", category_id: "classic", name: "Distracted Boyfriend", nameAr: "الحبيب المشتت" },
      { id: "expanding-brain", category_id: "classic", name: "Expanding Brain", nameAr: "العقل المتطور" },
      { id: "happy", category_id: "reactions", name: "Happy", nameAr: "سعيد" },
      { id: "sad", category_id: "reactions", name: "Sad", nameAr: "حزين" },
      { id: "angry", category_id: "reactions", name: "Angry", nameAr: "غاضب" },
      { id: "shocked", category_id: "reactions", name: "Shocked", nameAr: "مصدوم" },
      { id: "greetings", category_id: "whatsapp", name: "Greetings", nameAr: "تحيات" },
      { id: "celebrations", category_id: "whatsapp", name: "Celebrations", nameAr: "احتفالات" },
      { id: "daily", category_id: "whatsapp", name: "Everyday", nameAr: "يوميات" },
      { id: "short", category_id: "videos", name: "Short Clips", nameAr: "مقاطع قصيرة" },
      { id: "compilations", category_id: "videos", name: "Compilations", nameAr: "تجميعات" },
      { id: "football", category_id: "sports", name: "Football", nameAr: "كرة القدم" },
      { id: "basketball", category_id: "sports", name: "Basketball", nameAr: "كرة السلة" },
      { id: "esports", category_id: "sports", name: "Esports", nameAr: "الرياضات الإلكترونية" },
    ];

    for (const sub of subcategories) {
      try {
        await db.createSubcategory(sub);
      } catch (error) {
        // Subcategory might already exist
      }
    }

    console.log("Sample data initialized successfully!");
  }
}

// Start server (bind all interfaces for aaPanel / reverse proxy)
app.listen(PORT, "0.0.0.0", async () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
  console.log(`📡 API endpoints available at http://127.0.0.1:${PORT}/api`);
  console.log(`💚 Health check: http://127.0.0.1:${PORT}/api/health`);
  console.log(`📁 Uploads served at http://127.0.0.1:${PORT}/uploads`);

  try {
    await initializeDatabase();
    await initializeSampleData();
    startActivityCleanup();
    // Thumbnails for memes uploaded before they existed; runs in the background.
    backfillMedia().catch((error) => console.error("Media backfill failed:", error));
  } catch (error) {
    console.error("❌ Failed to initialize database:", error);
  }
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\nShutting down gracefully...");
  process.exit(0);
});
