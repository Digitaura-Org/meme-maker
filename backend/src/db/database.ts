import pool from "./mysql.js";
import { Category, Subcategory, Meme, MemeTemplate } from "../types/index.js";

class DatabaseManager {
	// Categories
	async getCategories(): Promise<Category[]> {
		const [categories] = await pool.query<any[]>(
			"SELECT * FROM categories ORDER BY created_at ASC"
		) as [any[], any];

		const categoriesWithSubcategories = await Promise.all(
			categories.map(async (category) => {
				const [subcategories] = await pool.query<any[]>(
					"SELECT * FROM subcategories WHERE category_id = ? ORDER BY created_at ASC",
					[category.id]
				) as [any[], any];
				return { ...category, subcategories };
			})
		);

		return categoriesWithSubcategories;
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
	async getMemes(filters?: {
		category?: string;
		subcategory?: string;
		search?: string;
		limit?: number;
		offset?: number;
	}): Promise<Meme[]> {
		let query = "SELECT * FROM memes WHERE 1=1";
		const params: any[] = [];

		if (filters?.category && filters.category !== "all") {
			query += " AND category_id = ?";
			params.push(filters.category);
		}

		if (filters?.subcategory) {
			query += " AND subcategory_id = ?";
			params.push(filters.subcategory);
		}

		if (filters?.search) {
			query += " AND (title LIKE ? OR titleAr LIKE ?)";
			const searchTerm = `%${filters.search}%`;
			params.push(searchTerm, searchTerm);
		}

		query += " ORDER BY created_at DESC";

		if (filters?.limit) {
			query += " LIMIT ?";
			params.push(filters.limit);
		}

		if (filters?.offset) {
			query += " OFFSET ?";
			params.push(filters.offset);
		}

		const [rows] = await pool.query<any[]>(query, params) as [any[], any];
		return rows;
	}

	async getMemeById(id: string): Promise<Meme | undefined> {
		const [rows] = await pool.query<any[]>(
			"SELECT * FROM memes WHERE id = ?",
			[id]
		) as [any[], any];
		return rows[0];
	}

	async createMeme(meme: Meme): Promise<Meme> {
		await pool.query(
			`INSERT INTO memes (id, type, title, titleAr, url, thumbnail, category_id, subcategory_id, likes, downloads)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			[
				meme.id,
				meme.type,
				meme.title,
				meme.titleAr,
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

	async incrementLikes(id: string): Promise<Meme | undefined> {
		await pool.query("UPDATE memes SET likes = likes + 1 WHERE id = ?", [id]);
		return this.getMemeById(id);
	}

	async incrementDownloads(id: string): Promise<Meme | undefined> {
		await pool.query("UPDATE memes SET downloads = downloads + 1 WHERE id = ?", [id]);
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
