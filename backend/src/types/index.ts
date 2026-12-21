export interface Category {
  id: string;
  name: string;
  nameAr: string;
  icon: string;
  subcategories?: Subcategory[];
  /** Memes in this category, from getCategories */
  memeCount?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  nameAr: string;
  memeCount?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Meme {
  id: string;
  type: "image" | "video" | "sticker" | "gif";
  /** May be empty, like titleAr */
  title: string;
  titleAr: string;
  /** Whether the site shows the title (default true) */
  showTitle?: boolean;
  url: string;
  thumbnail?: string;
  category_id: string;
  subcategory_id?: string;
  likes: number;
  downloads: number;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCategoryDto {
  id: string;
  name: string;
  nameAr: string;
  icon: string;
}

export interface UpdateCategoryDto {
  name?: string;
  nameAr?: string;
  icon?: string;
}

export interface CreateSubcategoryDto {
  id: string;
  category_id: string;
  name: string;
  nameAr: string;
}

export interface UpdateSubcategoryDto {
  name?: string;
  nameAr?: string;
}

export interface CreateMemeDto {
  id?: string;
  type: "image" | "video" | "sticker" | "gif";
  title?: string;
  titleAr?: string;
  showTitle?: boolean;
  url: string;
  thumbnail?: string;
  category_id: string;
  subcategory_id?: string;
  likes?: number;
  downloads?: number;
}

export interface UpdateMemeDto {
  type?: "image" | "video" | "sticker" | "gif";
  title?: string;
  titleAr?: string;
  showTitle?: boolean;
  url?: string;
  thumbnail?: string;
  category_id?: string;
  subcategory_id?: string;
}

export interface MemeTemplate {
  id: string;
  name: string;
  nameAr: string;
  image_url: string;
  category_id: string;
  subcategory_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateMemeTemplateDto {
  id?: string;
  name: string;
  nameAr: string;
  image_url: string;
  category_id: string;
  subcategory_id?: string;
}

export interface UpdateMemeTemplateDto {
  name?: string;
  nameAr?: string;
  image_url?: string;
  category_id?: string;
  subcategory_id?: string;
}

