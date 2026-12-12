import { Request, Response, NextFunction } from "express";

// Simple token-based authentication
// In production, use proper JWT or session management
export const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "admin-secret-token-change-in-production";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

export interface AuthRequest extends Request {
  user?: { username: string };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  if (token !== ADMIN_TOKEN) {
    return res.status(403).json({ error: "Invalid token" });
  }

  req.user = { username: ADMIN_USERNAME };
  next();
};

/** True when the request carries the admin token (for routes that are public but give admins more). */
export const isAdmin = (req: Request) => req.headers["authorization"]?.split(" ")[1] === ADMIN_TOKEN;

export const loginCredentials = {
  username: ADMIN_USERNAME,
  password: ADMIN_PASSWORD,
};

