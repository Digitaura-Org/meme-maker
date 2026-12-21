import pool from "./mysql.js";
import { Category, Subcategory, Meme, MemeTemplate } from "../types/index.js";

/** MySQL stores showTitle as 0 or 1. */
const toMeme = (row: any): Meme => ({ ...row, showTitle: Boolean(row.showTitle) });

class DatabaseManager {
	// Categories
	/** Every category with its subcategories, and how many memes each holds (memeCount). */
	async getCategories(): Promise<Category[]> {
		const [[categories], [subcategories], [counts]] = await Promise.all([
			pool.query("SELECT * FROM categories ORDER BY created_at ASC"),
			pool.query("SELECT * FROM subcategories ORDER BY created_at ASC"),
			pool.query("SELECT category_id, subcategory_id, COUNT(*) AS n FROM memes GROUP BY category_id, subcategory_id"),
		]) as [any[], any][];

		const byCategory = new Map<string, number>();
		const bySubcategory = new Map<string, number>();
		for (const row of counts) {
			byCategory.set(row.category_id, (byCategory.get(row.category_id) ?? 0) + Number(row.n));
			if (row.subcategory_id) bySubcategory.set(row.subcategory_id, Number(row.n));
		}

		return categories.map((category) => ({
			...category,
			memeCount: byCategory.get(category.id) ?? 0,
			subcategories: subcategories
				.filter((sub) => sub.category_id === category.id)
				.map((sub) => ({ ...sub, memeCount: bySubcategory.get(sub.id) ?? 0 })),
		}));
	}

	async getCategoryById(id: string): Promise<Category | undefined> {
		const [rows] = await pool.query<any[]>(
			"SELECT * FROM categories WHERE id = ?",
			[id]
		) as [any[], any];

		if (rows.length === 0) return undefined;

		const [subcategories] = await pool.query<any[]>(
			"SELECT * FROM subcategories WHERE category_id = ? ORDER BY created_at ASC",
			[id]
		) as [any[], any];

		return { ...rows[0], subcategories };
	}

	async createCategory(category: Omit<Category, "subcategories">): Promise<Category> {
		await pool.query(
			"INSERT INTO categories (id, name, nameAr, icon) VALUES (?, ?, ?, ?)",
			[category.id, category.name, category.nameAr, category.icon]
		);
		const created = await this.getCategoryById(category.id);
		if (!created) throw new Error(`Category ${category.id} not found after create`);
		return created;
	}

	async updateCategory(id: string, updates: Partial<Category>): Promise<Category | undefined> {
		const fields: string[] = [];
		const values: any[] = [];

		if (updates.name !== undefined) {
			fields.push("name = ?");
			values.push(updates.name);
		}
		if (updates.nameAr !== undefined) {
			fields.push("nameAr = ?");
			values.push(updates.nameAr);
		}
		if (updates.icon !== undefined) {
			fields.push("icon = ?");
			values.push(updates.icon);
		}

		if (fields.length > 0) {
			values.push(id);
			await pool.query(
				`UPDATE categories SET ${fields.join(", ")} WHERE id = ?`,
				values
			);
		}

		return this.getCategoryById(id);
	}

	async deleteCategory(id: string): Promise<boolean> {
		const [result] = await pool.query<any>(
			"DELETE FROM categories WHERE id = ?",
			[id]
		) as [any, any];
		return result.affectedRows > 0;
	}

	// Subcategories
	async getSubcategoriesByCategory(categoryId: string): Promise<Subcategory[]> {
		const [rows] = await pool.query<any[]>(
			"SELECT * FROM subcategories WHERE category_id = ? ORDER BY created_at ASC",
			[categoryId]
		) as [any[], any];
		return rows;
	}

	async getSubcategoryById(id: string): Promise<Subcategory | undefined> {
		const [rows] = await pool.query<any[]>(
			"SELECT * FROM subcategories WHERE id = ?",
			[id]
		) as [any[], any];
		return rows[0];
	}

	async createSubcategory(subcategory: Subcategory): Promise<Subcategory> {
		await pool.query(
			"INSERT INTO subcategories (id, category_id, name, nameAr) VALUES (?, ?, ?, ?)",
			[subcategory.id, subcategory.category_id, subcategory.name, subcategory.nameAr]
		);
		const created = await this.getSubcategoryById(subcategory.id);
		if (!created) throw new Error(`Subcategory ${subcategory.id} not found after create`);
		return created;
	}

	async updateSubcategory(id: string, updates: Partial<Subcategory>): Promise<Subcategory | undefined> {
		const fields: string[] = [];
		const values: any[] = [];

		if (updates.name !== undefined) {
			fields.push("name = ?");
			values.push(updates.name);
		}
		if (updates.nameAr !== undefined) {
			fields.push("nameAr = ?");
			values.push(updates.nameAr);
		}

		if (fields.length > 0) {
			values.push(id);
			await pool.query(
				`UPDATE subcategories SET ${fields.join(", ")} WHERE id = ?`,
				values
			);
		}

		return this.getSubcategoryById(id);
	}

	async deleteSubcategory(id: string): Promise<boolean> {
		const [result] = await pool.query<any>(
			"DELETE FROM subcategories WHERE id = ?",
			[id]
		) as [any, any];
		return result.affectedRows > 0;
	}

	// Memes
	/**
	 * sort: "new" (default), "top" (all-time likes and downloads) or "trending"
	 * (likes, downloads and page views from the last 7 days).
	 */
	async getMemes(filters?: {
		category?: string;
		subcategory?: string;
		search?: string;
		sort?: "new" | "top" | "trending";
		limit?: number;
		offset?: number;
	}): Promise<Meme[]> {
		let query = "SELECT m.* FROM memes m";
		const params: any[] = [];

		if (filters?.sort === "trending") {
			query += `
			LEFT JOIN (
				SELECT meme_id, SUM(IF(kind = 'like', 3, 2)) AS score FROM meme_reactions
				WHERE created_at >= NOW() - INTERVAL 7 DAY GROUP BY meme_id
			) r ON r.meme_id = m.id
			LEFT JOIN (
				SELECT SUBSTRING(path, 7) AS meme_id, COUNT(DISTINCT visitor_id) AS views FROM visitor_events
				WHERE action = 'page_view' AND path LIKE '/meme/%' AND created_at >= NOW() - INTERVAL 7 DAY GROUP BY path
			) v ON v.meme_id = m.id`;
		}
		query += " WHERE 1=1";

		if (filters?.category && filters.category !== "all") {
			query += " AND m.category_id = ?";
			params.push(filters.category);
		}

		if (filters?.subcategory) {
			query += " AND m.subcategory_id = ?";
			params.push(filters.subcategory);
		}

		if (filters?.search) {
			query += " AND (m.title LIKE ? OR m.titleAr LIKE ?)";
			const searchTerm = `%${filters.search.replace(/[\\%_]/g, "\\$&")}%`;
			params.push(searchTerm, searchTerm);
		}

		if (filters?.sort === "trending") {
			query += " ORDER BY COALESCE(r.score, 0) + COALESCE(v.views, 0) DESC, m.created_at DESC";
		} else if (filters?.sort === "top") {
			query += " ORDER BY m.likes + m.downloads DESC, m.created_at DESC";
		} else {
			query += " ORDER BY m.created_at DESC";
		}

		if (filters?.limit) {
			query += " LIMIT ?";
			params.push(filters.limit);
			if (filters.offset) {
				query += " OFFSET ?";
				params.push(filters.offset);
			}
		}

		const [rows] = await pool.query<any[]>(query, params) as [any[], any];
		return rows.map(toMeme);
	}

	async getMemeById(id: string): Promise<Meme | undefined> {
		const [rows] = await pool.query<any[]>(
			"SELECT * FROM memes WHERE id = ?",
			[id]
		) as [any[], any];
		return rows[0] && toMeme(rows[0]);
	}

	async createMeme(meme: Meme): Promise<Meme> {
		await pool.query(
			`INSERT INTO memes (id, type, title, titleAr, showTitle, url, thumbnail, category_id, subcategory_id, likes, downloads)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			[
				meme.id,
				meme.type,
				meme.title,
				meme.titleAr,
				meme.showTitle ?? true,
				meme.url,
				meme.thumbnail || null,
				meme.category_id,
				meme.subcategory_id || null,
				meme.likes || 0,
				meme.downloads || 0,
			]
		);
		const created = await this.getMemeById(meme.id);
		if (!created) throw new Error(`Meme ${meme.id} not found after create`);
		return created;
	}

	async updateMeme(id: string, updates: Partial<Meme>): Promise<Meme | undefined> {
		const fields: string[] = [];
		const values: any[] = [];

		if (updates.type !== undefined) {
			fields.push("type = ?");
			values.push(updates.type);
		}
		if (updates.title !== undefined) {
			fields.push("title = ?");
			values.push(updates.title);
		}
		if (updates.titleAr !== undefined) {
			fields.push("titleAr = ?");
			values.push(updates.titleAr);
		}
		if (updates.showTitle !== undefined) {
			fields.push("showTitle = ?");
			values.push(updates.showTitle);
		}
		if (updates.url !== undefined) {
			fields.push("url = ?");
			values.push(updates.url);
		}
		if (updates.thumbnail !== undefined) {
			fields.push("thumbnail = ?");
			values.push(updates.thumbnail);
		}
		if (updates.category_id !== undefined) {
			fields.push("category_id = ?");
			values.push(updates.category_id);
		}
		if (updates.subcategory_id !== undefined) {
			fields.push("subcategory_id = ?");
			values.push(updates.subcategory_id || null);
		}

		if (fields.length > 0) {
			values.push(id);
			await pool.query(
				`UPDATE memes SET ${fields.join(", ")} WHERE id = ?`,
				values
			);
		}

		return this.getMemeById(id);
	}

	async deleteMeme(id: string): Promise<boolean> {
		const [result] = await pool.query<any>(
			"DELETE FROM memes WHERE id = ?",
			[id]
		) as [any, any];
		return result.affectedRows > 0;
	}

	/**
	 * Counts a like or download once per visitor. Returns the meme, or undefined if it
	 * doesn't exist. Repeating the request leaves the counter as it is.
	 */
	async addReaction(id: string, kind: "like" | "download", visitorId: string): Promise<Meme | undefined> {
		const meme = await this.getMemeById(id);
		if (!meme) return undefined;
		const [result] = await pool.query<any>(
			"INSERT IGNORE INTO meme_reactions (meme_id, kind, visitor_id) VALUES (?, ?, ?)",
			[id, kind, visitorId]
		) as [any, any];
		if (result.affectedRows > 0) {
			const column = kind === "like" ? "likes" : "downloads";
			await pool.query(`UPDATE memes SET ${column} = ${column} + 1 WHERE id = ?`, [id]);
		}
		return this.getMemeById(id);
	}

	/** Takes back a like. Only one this visitor gave can be taken back. */
	async removeLike(id: string, visitorId: string): Promise<Meme | undefined> {
		const [result] = await pool.query<any>(
			"DELETE FROM meme_reactions WHERE meme_id = ? AND kind = 'like' AND visitor_id = ?",
			[id, visitorId]
		) as [any, any];
		if (result.affectedRows > 0) {
			await pool.query("UPDATE memes SET likes = GREATEST(likes - 1, 0) WHERE id = ?", [id]);
		}
		return this.getMemeById(id);
	}

	// Templates
	async getTemplates(filters?: { category?: string; subcategory?: string }): Promise<MemeTemplate[]> {
		let query = "SELECT * FROM templates WHERE 1=1";
		const params: any[] = [];

		if (filters?.category) {
			query += " AND category_id = ?";
			params.push(filters.category);
		}

		if (filters?.subcategory) {
			query += " AND subcategory_id = ?";
			params.push(filters.subcategory);
		}

		query += " ORDER BY created_at DESC";

		const [rows] = await pool.query<any[]>(query, params) as [any[], any];
		return rows;
	}

	async getTemplateById(id: string): Promise<MemeTemplate | undefined> {
		const [rows] = await pool.query<any[]>(
			"SELECT * FROM templates WHERE id = ?",
			[id]
		) as [any[], any];
		return rows[0];
	}

	async createTemplate(template: MemeTemplate): Promise<MemeTemplate> {
		await pool.query(
			"INSERT INTO templates (id, name, nameAr, image_url, category_id, subcategory_id) VALUES (?, ?, ?, ?, ?, ?)",
			[
				template.id,
				template.name,
				template.nameAr,
				template.image_url,
				template.category_id,
				template.subcategory_id || null,
			]
		);
		const created = await this.getTemplateById(template.id);
		if (!created) throw new Error(`Template ${template.id} not found after create`);
		return created;
	}

	async updateTemplate(id: string, updates: Partial<MemeTemplate>): Promise<MemeTemplate | undefined> {
		const fields: string[] = [];
		const values: any[] = [];

		if (updates.name !== undefined) {
			fields.push("name = ?");
			values.push(updates.name);
		}
		if (updates.nameAr !== undefined) {
			fields.push("nameAr = ?");
			values.push(updates.nameAr);
		}
		if (updates.image_url !== undefined) {
			fields.push("image_url = ?");
			values.push(updates.image_url);
		}
		if (updates.category_id !== undefined) {
			fields.push("category_id = ?");
			values.push(updates.category_id);
		}
		if (updates.subcategory_id !== undefined) {
			fields.push("subcategory_id = ?");
			values.push(updates.subcategory_id || null);
		}

		if (fields.length > 0) {
			values.push(id);
			await pool.query(
				`UPDATE templates SET ${fields.join(", ")} WHERE id = ?`,
				values
			);
		}

		return this.getTemplateById(id);
	}

	async deleteTemplate(id: string): Promise<boolean> {
		const [result] = await pool.query<any>(
			"DELETE FROM templates WHERE id = ?",
			[id]
		) as [any, any];
		return result.affectedRows > 0;
	}
}

const db = new DatabaseManager();
export default db;
