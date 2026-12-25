import pool from "./mysql.js";
import { Category, Subcategory, Meme, MemeTemplate } from "../types/index.js";

/** MySQL stores booleans as 0 or 1. */
const toRow = (row: any) => ({ ...row, visible: Boolean(row.visible) });
const toMeme = (row: any): Meme => ({ ...toRow(row), showTitle: Boolean(row.showTitle) });

/** What visitors may see, optionally in one language only. Without it, everything is returned (admin). */
export interface SiteView {
	lang?: string;
}

/** Joins and conditions for memes (m) on the site: a meme also follows its category and subcategory. */
function siteMemes({ lang }: SiteView) {
	const joins = `
		JOIN categories c ON c.id = m.category_id
		LEFT JOIN subcategories s ON s.id = m.subcategory_id`;
	let where = " AND m.visible = 1 AND c.visible = 1 AND COALESCE(s.visible, 1) = 1";
	if (lang) where += " AND m.language IN ('all', ?) AND c.language IN ('all', ?) AND COALESCE(s.language, 'all') IN ('all', ?)";
	return { joins, where, params: lang ? [lang, lang, lang] : [] };
}

class DatabaseManager {
	// Categories
	/**
	 * Categories with their subcategories, and how many memes each holds (memeCount).
	 * For the site, hidden ones are left out and only memes in its language are counted;
	 * categories in other languages stay in the list, marked by their language.
	 */
	async getCategories(site?: SiteView): Promise<Category[]> {
		const shown = site ? "WHERE visible = 1" : "";
		const memes = site && siteMemes(site);
		const [[categories], [subcategories], [counts]] = await Promise.all([
			pool.query(`SELECT * FROM categories ${shown} ORDER BY created_at ASC`),
			pool.query(`SELECT * FROM subcategories ${shown} ORDER BY created_at ASC`),
			pool.query(
				`SELECT m.category_id, m.subcategory_id, COUNT(*) AS n FROM memes m ${memes?.joins ?? ""}
				WHERE 1=1 ${memes?.where ?? ""} GROUP BY m.category_id, m.subcategory_id`,
				memes?.params ?? []
			),
		]) as [any[], any][];

		const byCategory = new Map<string, number>();
		const bySubcategory = new Map<string, number>();
		for (const row of counts) {
			byCategory.set(row.category_id, (byCategory.get(row.category_id) ?? 0) + Number(row.n));
			if (row.subcategory_id) bySubcategory.set(row.subcategory_id, Number(row.n));
		}

		return categories.map((category) => ({
			...toRow(category),
			memeCount: byCategory.get(category.id) ?? 0,
			subcategories: subcategories
				.filter((sub) => sub.category_id === category.id)
				.map((sub) => ({ ...toRow(sub), memeCount: bySubcategory.get(sub.id) ?? 0 })),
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

		return { ...toRow(rows[0]), subcategories: subcategories.map(toRow) };
	}

	async createCategory(category: Omit<Category, "subcategories">): Promise<Category> {
		await pool.query(
			"INSERT INTO categories (id, name, nameAr, icon, language, visible) VALUES (?, ?, ?, ?, ?, ?)",
			[category.id, category.name, category.nameAr, category.icon, category.language ?? "all", category.visible ?? true]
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
		if (updates.language !== undefined) {
			fields.push("language = ?");
			values.push(updates.language);
		}
		if (updates.visible !== undefined) {
			fields.push("visible = ?");
			values.push(updates.visible);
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
		return rows.map(toRow);
	}

	async getSubcategoryById(id: string): Promise<Subcategory | undefined> {
		const [rows] = await pool.query<any[]>(
			"SELECT * FROM subcategories WHERE id = ?",
			[id]
		) as [any[], any];
		return rows[0] && toRow(rows[0]);
	}

	async createSubcategory(subcategory: Subcategory): Promise<Subcategory> {
		await pool.query(
			"INSERT INTO subcategories (id, category_id, name, nameAr, language, visible) VALUES (?, ?, ?, ?, ?, ?)",
			[subcategory.id, subcategory.category_id, subcategory.name, subcategory.nameAr, subcategory.language ?? "all", subcategory.visible ?? true]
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
		if (updates.language !== undefined) {
			fields.push("language = ?");
			values.push(updates.language);
		}
		if (updates.visible !== undefined) {
			fields.push("visible = ?");
			values.push(updates.visible);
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
		site?: SiteView;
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
		const site = filters?.site && siteMemes(filters.site);
		if (site) query += site.joins;
		query += " WHERE 1=1";
		if (site) {
			query += site.where;
			params.push(...site.params);
		}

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

	/** The meme, unless it, its category or its subcategory is hidden from the site. */
	async getSiteMeme(id: string): Promise<Meme | undefined> {
		const { joins, where } = siteMemes({});
		const [rows] = await pool.query<any[]>(`SELECT m.* FROM memes m ${joins} WHERE m.id = ? ${where}`, [id]) as [any[], any];
		return rows[0] && toMeme(rows[0]);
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
			`INSERT INTO memes (id, type, title, titleAr, showTitle, language, visible, url, thumbnail, category_id, subcategory_id, likes, downloads)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			[
				meme.id,
				meme.type,
				meme.title,
				meme.titleAr,
				meme.showTitle ?? true,
				meme.language ?? "all",
				meme.visible ?? true,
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
		if (updates.language !== undefined) {
			fields.push("language = ?");
			values.push(updates.language);
		}
		if (updates.visible !== undefined) {
			fields.push("visible = ?");
			values.push(updates.visible);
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
