import express from "express";
import { loginCredentials, ADMIN_TOKEN } from "../middleware/auth.js";
import { recordActivity } from "../activity/store.js";

const router = express.Router();

/** Sign-ins show up in the visitor log. What was typed is never stored. */
function logSignIn(req: express.Request, action: "admin_login" | "admin_login_failed") {
  const id = req.body.visitorId;
  const visitorId = typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id) ? id : undefined;
  recordActivity(req, { action, visitorId, path: "/admin" }).catch((error) =>
    console.error("Failed to record sign-in:", error),
  );
}

// Login endpoint
router.post("/login", (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }

    if (username === loginCredentials.username && password === loginCredentials.password) {
      logSignIn(req, "admin_login");
      res.json({
        success: true,
        token: ADMIN_TOKEN,
        message: "Login successful",
      });
    } else {
      logSignIn(req, "admin_login_failed");
      res.status(401).json({ error: "Invalid credentials" });
    }
  } catch (error) {
    res.status(500).json({ error: "Login failed" });
  }
});

// Verify token endpoint
router.get("/verify", (req, res) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token || token !== ADMIN_TOKEN) {
    return res.status(401).json({ valid: false, error: "Invalid token" });
  }

  res.json({ valid: true, message: "Token is valid" });
});

export default router;


