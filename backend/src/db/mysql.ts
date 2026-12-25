import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, "../../.env") });

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "3306"),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "meme_maker",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Initialize database schema
export async function initializeDatabase() {
  try {
    // Create database if it doesn't exist
    const connection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
    await connection.end();

    // Create tables
    await pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        nameAr VARCHAR(255) NOT NULL,
        icon VARCHAR(10) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS subcategories (
        id VARCHAR(255) PRIMARY KEY,
        category_id VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        nameAr VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS memes (
        id VARCHAR(255) PRIMARY KEY,
        type ENUM('image', 'video', 'sticker', 'gif') NOT NULL,
        title VARCHAR(255) NOT NULL,
        titleAr VARCHAR(255) NOT NULL,
        showTitle TINYINT(1) NOT NULL DEFAULT 1,
        url VARCHAR(500) NOT NULL,
        thumbnail VARCHAR(500),
        category_id VARCHAR(255) NOT NULL,
        subcategory_id VARCHAR(255),
        likes INT DEFAULT 0,
        downloads INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
        FOREIGN KEY (subcategory_id) REFERENCES subcategories(id) ON DELETE SET NULL,
        INDEX idx_category (category_id),
        INDEX idx_subcategory (subcategory_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Databases created before memes could hide their title
    const [showTitle] = (await pool.query("SHOW COLUMNS FROM memes LIKE 'showTitle'")) as [any[], any];
    if (showTitle.length === 0) {
      await pool.query("ALTER TABLE memes ADD COLUMN showTitle TINYINT(1) NOT NULL DEFAULT 1 AFTER titleAr");
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS templates (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        nameAr VARCHAR(255) NOT NULL,
        image_url VARCHAR(500) NOT NULL,
        category_id VARCHAR(255) NOT NULL,
        subcategory_id VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
        FOREIGN KEY (subcategory_id) REFERENCES subcategories(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // What visitors do on the site, shown in the admin dashboard (see src/activity/)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS visitor_events (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        visitor_id VARCHAR(64) NOT NULL,
        ip VARCHAR(45) NOT NULL,
        country CHAR(2),
        region VARCHAR(120),
        city VARCHAR(120),
        action VARCHAR(30) NOT NULL,
        path VARCHAR(300) NOT NULL,
        detail VARCHAR(200),
        referrer VARCHAR(200),
        lang VARCHAR(5),
        browser VARCHAR(30),
        os VARCHAR(30),
        device VARCHAR(10),
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_created (created_at),
        INDEX idx_visitor (visitor_id, id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // One like and one download per visitor per meme, so the counters can't be pumped
    // by repeating a request. Also feeds the 7-day trending score.
    await pool.query(`
      CREATE TABLE IF NOT EXISTS meme_reactions (
        meme_id VARCHAR(255) NOT NULL,
        visitor_id VARCHAR(64) NOT NULL,
        kind ENUM('like', 'download') NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (meme_id, kind, visitor_id),
        INDEX idx_recent (created_at),
        FOREIGN KEY (meme_id) REFERENCES memes(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Copyright and abuse reports sent from meme pages and /dmca.
    // No foreign key: a report must survive the meme being taken down.
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reports (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        meme_id VARCHAR(255),
        reason VARCHAR(30) NOT NULL,
        message VARCHAR(2000),
        email VARCHAR(200),
        url VARCHAR(500),
        ip VARCHAR(45) NOT NULL,
        status ENUM('open', 'resolved') NOT NULL DEFAULT 'open',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_status (status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Which language each one appears in ("all" or a language code), and whether the site shows it
    for (const table of ["categories", "subcategories", "memes"]) {
      await addColumn(table, "language", "VARCHAR(5) NOT NULL DEFAULT 'all'");
      await addColumn(table, "visible", "TINYINT(1) NOT NULL DEFAULT 1");
    }

    await normalizeSlugs();

    console.log("✅ Database initialized successfully");
  } catch (error) {
    console.error("❌ Database initialization error:", error);
    throw error;
  }
}

export default pool;

/** Adds a column to a table created before the column existed. */
async function addColumn(table: string, column: string, definition: string) {
  const [found] = (await pool.query(`SHOW COLUMNS FROM ${table} LIKE '${column}'`)) as [any[], any];
  if (found.length === 0) await pool.query(`ALTER TABLE ${table} ADD COLUMN \`${column}\` ${definition}`);
}



/**
 * Older categories were created with IDs such as "arabic movies", which end up as
 * /memes/cinema/arabic%20movies. Gives each one a clean ID and moves everything
 * that points at it. The old URLs redirect (see seo/index.ts).
 */
async function normalizeSlugs() {
  const { slugify } = await import("../lib/slug.js");
  const conn = await pool.getConnection();
  const freeId = async (table: string, wanted: string) => {
    let id = wanted || "category";
    for (let n = 2; ; n++) {
      const [rows] = (await conn.query(`SELECT 1 FROM ${table} WHERE id = ?`, [id])) as [any[], any];
      if (rows.length === 0) return id;
      id = `${wanted}-${n}`;
    }
  };
  try {
    const [cats] = (await conn.query("SELECT id FROM categories")) as [any[], any];
    for (const { id } of cats) {
      if (slugify(id) === id) continue;
      const next = await freeId("categories", slugify(id));
      await conn.beginTransaction();
      await conn.query(
        "INSERT INTO categories (id, name, nameAr, icon, language, visible, created_at) SELECT ?, name, nameAr, icon, language, visible, created_at FROM categories WHERE id = ?",
        [next, id],
      );
      for (const table of ["subcategories", "memes", "templates"]) {
        await conn.query(`UPDATE ${table} SET category_id = ? WHERE category_id = ?`, [next, id]);
      }
      await conn.query("DELETE FROM categories WHERE id = ?", [id]);
      await conn.commit();
      console.log(`Renamed category "${id}" to "${next}"`);
    }

    const [subs] = (await conn.query("SELECT id FROM subcategories")) as [any[], any];
    for (const { id } of subs) {
      if (slugify(id) === id) continue;
      const next = await freeId("subcategories", slugify(id));
      await conn.beginTransaction();
      await conn.query(
        "INSERT INTO subcategories (id, category_id, name, nameAr, language, visible, created_at) SELECT ?, category_id, name, nameAr, language, visible, created_at FROM subcategories WHERE id = ?",
        [next, id],
      );
      for (const table of ["memes", "templates"]) {
        await conn.query(`UPDATE ${table} SET subcategory_id = ? WHERE subcategory_id = ?`, [next, id]);
      }
      await conn.query("DELETE FROM subcategories WHERE id = ?", [id]);
      await conn.commit();
      console.log(`Renamed subcategory "${id}" to "${next}"`);
    }
  } catch (error) {
    await conn.rollback().catch(() => undefined);
    console.error("Failed to clean up category IDs:", error);
  } finally {
    conn.release();
  }
}
