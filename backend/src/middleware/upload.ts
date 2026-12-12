import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync, existsSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadDir = path.join(__dirname, "../../uploads");
const maxFileSize = parseInt(process.env.MAX_FILE_SIZE || "10485760"); // 10MB default

// Create uploads directory if it doesn't exist
if (!existsSync(uploadDir)) {
  mkdirSync(uploadDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // name-timestamp-random.ext, with the extension taken from the file type
    // (a ".jfif" upload is saved as ".jpg") and a name that is safe in a URL.
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = EXTENSIONS[file.mimetype] ?? path.extname(file.originalname).toLowerCase();
    const name =
      path
        .basename(file.originalname, path.extname(file.originalname))
        .normalize("NFKC")
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "meme";
    cb(null, `${name}-${uniqueSuffix}${ext}`);
  },
});

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/x-msvideo": ".avi",
};

// File filter - only allow images, videos, and gifs
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimes = [
    // Images
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    // Videos
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-msvideo", // .avi
    // GIFs (animated)
    "image/gif",
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed types: images, videos, and gifs`));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxFileSize,
  },
});

// Helper to determine file type from mimetype
export function getFileType(mimetype: string): "image" | "video" | "gif" | "sticker" {
  if (mimetype === "image/gif") return "gif";
  if (mimetype.startsWith("image/")) return "image";
  if (mimetype.startsWith("video/")) return "video";
  return "sticker"; // fallback
}


