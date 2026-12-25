import type { Lang } from "@/i18n/translations";
import type { Audience } from "@/lib/audience";
import { getVisitorId, type VisitorAction } from "./activity";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3017/api";
const FILE_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

/** Turn a stored path (`/uploads/...`) or absolute URL into a loadable file URL. */
export function getFileUrl(path: string): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${FILE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

// Get auth token from localStorage
const getAuthToken = (): string | null => {
  return localStorage.getItem("admin_token");
};

// Set auth token in localStorage
export const setAuthToken = (token: string): void => {
  localStorage.setItem("admin_token", token);
};

// Remove auth token from localStorage
export const removeAuthToken = (): void => {
  localStorage.removeItem("admin_token");
};

// Get headers with auth token if available
const getAuthHeaders = (): HeadersInit => {
  const token = getAuthToken();
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

/** Throw an Error carrying the server's message when it sent one. */
async function failWith(response: Response, fallback: string): Promise<never> {
  if (response.status === 401) throw new Error("Authentication required");
  let message = fallback;
  try {
    const body = await response.json();
    if (body?.error) message = body.details ? `${body.error}: ${body.details}` : body.error;
  } catch {
    // body was not JSON
  }
  throw new Error(message);
}

export interface Category extends Audience {
  id: string;
  name: string;
  nameAr: string;
  icon: string;
  subcategories?: Subcategory[];
  /** How many memes it holds */
  memeCount?: number;
}

export interface Subcategory extends Audience {
  id: string;
  category_id: string;
  name: string;
  nameAr: string;
  memeCount?: number;
}

export interface Meme extends Audience {
  id: string;
  type: "image" | "video" | "sticker" | "gif";
  /** May be empty, like titleAr */
  title: string;
  titleAr: string;
  /** Whether the site shows the title */
  showTitle: boolean;
  url: string;
  thumbnail?: string;
  category_id: string;
  subcategory_id?: string;
  likes: number;
  downloads: number;
}

// Categories API
export const categoriesApi = {
  /**
   * With `lang`: what visitors may see, counting the memes in that language. Categories in other
   * languages are included, so filter with inLanguage(). Without it, admins get hidden ones too.
   */
  getAll: async (lang?: Lang): Promise<Category[]> => {
    const response = await fetch(`${API_BASE_URL}/categories${lang ? `?lang=${lang}` : ""}`, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error("Failed to fetch categories");
    return response.json();
  },

  getById: async (id: string): Promise<Category> => {
    const response = await fetch(`${API_BASE_URL}/categories/${id}`);
    if (!response.ok) throw new Error("Failed to fetch category");
    return response.json();
  },

  create: async (category: Omit<Category, "subcategories">): Promise<Category> => {
    const response = await fetch(`${API_BASE_URL}/categories`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(category),
    });
    if (!response.ok) await failWith(response, "Failed to create category");
    return response.json();
  },

  update: async (id: string, updates: Partial<Category>): Promise<Category> => {
    const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    if (!response.ok) await failWith(response, "Failed to update category");
    return response.json();
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!response.ok) await failWith(response, "Failed to delete category");
  },
};

// Memes API
export const memesApi = {
  getAll: async (filters?: {
    /** The site always sends its language, and gets only what visitors may see in it */
    lang?: Lang;
    category?: string;
    subcategory?: string;
    search?: string;
    sort?: "new" | "top" | "trending";
    limit?: number;
    offset?: number;
  }): Promise<Meme[]> => {
    const params = new URLSearchParams();
    if (filters?.category) params.append("category", filters.category);
    if (filters?.subcategory) params.append("subcategory", filters.subcategory);
    if (filters?.lang) params.append("lang", filters.lang);
    if (filters?.search) params.append("search", filters.search);
    if (filters?.sort) params.append("sort", filters.sort);
    if (filters?.limit) params.append("limit", filters.limit.toString());
    if (filters?.offset) params.append("offset", filters.offset.toString());

    const url = `${API_BASE_URL}/memes${params.toString() ? `?${params.toString()}` : ""}`;
    // Signed-in admins get every meme when no language or limit is given; visitors get one page.
    const response = await fetch(url, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error("Failed to fetch memes");
    return response.json();
  },

  /** Returns null when the meme doesn't exist. */
  getById: async (id: string): Promise<Meme | null> => {
    const response = await fetch(`${API_BASE_URL}/memes/${encodeURIComponent(id)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error("Failed to fetch meme");
    return response.json();
  },

  create: async (meme: Omit<Meme, "id" | "likes" | "downloads"> & { id?: string; file?: File }): Promise<Meme> => {
    const formData = new FormData();
    
    // If file is provided, add it to FormData
    if (meme.file) {
      formData.append("file", meme.file);
    }
    
    // Add other fields
    formData.append("type", meme.type);
    formData.append("title", meme.title);
    formData.append("titleAr", meme.titleAr);
    formData.append("showTitle", String(meme.showTitle));
    formData.append("language", meme.language);
    formData.append("visible", String(meme.visible));
    if (meme.url && !meme.file) {
      formData.append("url", meme.url);
    }
    if (meme.thumbnail) {
      formData.append("thumbnail", meme.thumbnail);
    }
    formData.append("category_id", meme.category_id);
    if (meme.subcategory_id) {
      formData.append("subcategory_id", meme.subcategory_id);
    }
    if (meme.id) {
      formData.append("id", meme.id);
    }

    const token = getAuthToken();
    const headers: HeadersInit = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/memes`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!response.ok) await failWith(response, "Failed to create meme");
    return response.json();
  },

  /** Pass `file` to replace the media; the server then sets url, type and thumbnail from it. */
  update: async (id: string, updates: Partial<Meme> & { file?: File }): Promise<Meme> => {
    const { file, ...fields } = updates;
    let response: Response;
    if (file) {
      const formData = new FormData();
      formData.append("file", file);
      for (const [key, value] of Object.entries(fields)) {
        if (value !== undefined && value !== null) formData.append(key, String(value));
      }
      const token = getAuthToken();
      response = await fetch(`${API_BASE_URL}/memes/${id}`, {
        method: "PUT",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
    } else {
      response = await fetch(`${API_BASE_URL}/memes/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(fields),
      });
    }
    if (!response.ok) await failWith(response, "Failed to update meme");
    return response.json();
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/memes/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!response.ok) await failWith(response, "Failed to delete meme");
  },

  /** Counted once per visitor. `undo` takes the like back. */
  like: (id: string, undo = false) => react(id, "like", undo ? "DELETE" : "POST"),

  /** Counted once per visitor. */
  download: (id: string) => react(id, "download", "POST"),
};

async function react(id: string, kind: "like" | "download", method: "POST" | "DELETE"): Promise<Meme> {
  const response = await fetch(`${API_BASE_URL}/memes/${encodeURIComponent(id)}/${kind}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitorId: getVisitorId() }),
  });
  if (!response.ok) throw new Error(`Failed to save ${kind}`);
  return response.json();
}

// Copyright and abuse reports
export const REPORT_REASONS = ["copyright", "offensive", "personal", "spam", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export interface Report {
  id: number;
  memeId: string | null;
  memeTitle: string | null;
  reason: ReportReason;
  message: string | null;
  email: string | null;
  url: string | null;
  ip: string;
  status: "open" | "resolved";
  time: number;
}

export const reportsApi = {
  send: async (report: { memeId?: string; reason: ReportReason; message?: string; email?: string; url?: string }) => {
    const response = await fetch(`${API_BASE_URL}/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
    });
    if (!response.ok) await failWith(response, "Failed to send report");
  },

  list: async (): Promise<Report[]> => {
    const response = await fetch(`${API_BASE_URL}/reports`, { headers: getAuthHeaders() });
    if (!response.ok) await failWith(response, "Failed to load reports");
    return response.json();
  },

  setStatus: async (id: number, status: Report["status"]) => {
    const response = await fetch(`${API_BASE_URL}/reports/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!response.ok) await failWith(response, "Failed to update report");
  },

  delete: async (id: number) => {
    const response = await fetch(`${API_BASE_URL}/reports/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    if (!response.ok) await failWith(response, "Failed to delete report");
  },
};

// Subcategories API
export const subcategoriesApi = {
  create: async (categoryId: string, subcategory: Omit<Subcategory, "category_id">): Promise<Subcategory> => {
    const response = await fetch(`${API_BASE_URL}/categories/${categoryId}/subcategories`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ ...subcategory, category_id: categoryId }),
    });
    if (!response.ok) await failWith(response, "Failed to create subcategory");
    return response.json();
  },

  update: async (id: string, updates: Partial<Pick<Subcategory, "name" | "nameAr" | "language" | "visible">>): Promise<Subcategory> => {
    const response = await fetch(`${API_BASE_URL}/categories/subcategories/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    if (!response.ok) await failWith(response, "Failed to update subcategory");
    return response.json();
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/categories/subcategories/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!response.ok) await failWith(response, "Failed to delete subcategory");
  },
};

// Meme Templates API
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

export const templatesApi = {
  getAll: async (filters?: {
    category?: string;
    subcategory?: string;
  }): Promise<MemeTemplate[]> => {
    const params = new URLSearchParams();
    if (filters?.category) params.append("category", filters.category);
    if (filters?.subcategory) params.append("subcategory", filters.subcategory);

    const url = `${API_BASE_URL}/templates${params.toString() ? `?${params.toString()}` : ""}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Failed to fetch templates");
    return response.json();
  },

  getById: async (id: string): Promise<MemeTemplate> => {
    const response = await fetch(`${API_BASE_URL}/templates/${id}`);
    if (!response.ok) throw new Error("Failed to fetch template");
    return response.json();
  },

  create: async (template: Omit<MemeTemplate, "id" | "created_at" | "updated_at"> & { id?: string }): Promise<MemeTemplate> => {
    const response = await fetch(`${API_BASE_URL}/templates`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(template),
    });
    if (!response.ok) await failWith(response, "Failed to create template");
    return response.json();
  },

  update: async (id: string, updates: Partial<MemeTemplate>): Promise<MemeTemplate> => {
    const response = await fetch(`${API_BASE_URL}/templates/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    });
    if (!response.ok) await failWith(response, "Failed to update template");
    return response.json();
  },

  delete: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/templates/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!response.ok) await failWith(response, "Failed to delete template");
  },
};

// Visitor activity API (admin only; visitors report through lib/activity.ts)
export type ActivityAction = VisitorAction | "admin_login" | "admin_login_failed";

export interface ActivityEvent {
  id: number;
  visitorId: string;
  ip: string;
  country: string | null;
  region: string | null;
  city: string | null;
  action: ActivityAction;
  path: string;
  detail: string | null;
  referrer: string | null;
  lang: string | null;
  browser: string | null;
  os: string | null;
  device: "desktop" | "mobile" | "tablet" | null;
  /** Milliseconds since 1970 */
  time: number;
}

/** A visitor's latest action, plus totals for the chosen filters. */
export interface ActivityVisitor extends ActivityEvent {
  events: number;
  firstSeen: number;
}

export interface ActivitySummary {
  online: number;
  visitors: number;
  views: number;
  events: number;
  /** `day` counts days since 1970 in the admin's time zone */
  days: { day: number; visitors: number }[];
  countries: { country: string; visitors: number }[];
  pages: { path: string; views: number }[];
}

export interface ActivityFilters {
  from?: number;
  action?: string;
  country?: string;
  visitor?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

async function getActivity<T>(path: string, query: object): Promise<T> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const response = await fetch(`${API_BASE_URL}/activity${path}?${params}`, { headers: getAuthHeaders() });
  if (!response.ok) await failWith(response, "Failed to load visitor activity");
  return response.json();
}

export const activityApi = {
  events: (filters: ActivityFilters) => getActivity<{ items: ActivityEvent[]; total: number }>("", filters),
  visitors: (filters: ActivityFilters) => getActivity<{ items: ActivityVisitor[]; total: number }>("/visitors", filters),
  summary: (from: number, tz: number) => getActivity<ActivitySummary>("/summary", { from, tz }),

  deleteVisitor: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/activity/visitors/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!response.ok) await failWith(response, "Failed to delete visitor");
  },
};

// Auth API
export const authApi = {
  login: async (username: string, password: string, visitorId: string): Promise<{ token: string }> => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, visitorId }),
    });
    if (!response.ok) throw new Error("Invalid credentials");
    const data = await response.json();
    setAuthToken(data.token);
    return data;
  },

  verify: async (): Promise<boolean> => {
    const token = getAuthToken();
    if (!token) return false;
    
    const response = await fetch(`${API_BASE_URL}/auth/verify`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      removeAuthToken();
      return false;
    }
    const data = await response.json();
    return data.valid === true;
  },

  logout: (): void => {
    removeAuthToken();
  },
};

