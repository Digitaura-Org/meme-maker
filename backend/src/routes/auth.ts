import express from "express";
import { loginCredentials, ADMIN_TOKEN } from "../middleware/auth.js";

const router = express.Router();

// Login endpoint
router.post("/login", (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }

    if (username === loginCredentials.username && password === loginCredentials.password) {
      res.json({
        success: true,
        token: ADMIN_TOKEN,
        message: "Login successful",
      });
    } else {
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


