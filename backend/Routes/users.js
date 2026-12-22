const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db/Pool");

const router = express.Router();

// POST /users  -> register
router.post("/", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (email === password) {
      return res.status(400).json({ error: "Email and password cannot be the same" });
    }

    const cleanEmail = email.trim().toLowerCase();

    const [existing] = await db.query("SELECT id FROM Users WHERE email = ?", [cleanEmail]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      "INSERT INTO Users (username, email, password) VALUES (?, ?, ?)",
      [username.trim(), cleanEmail, hashed]
    );

    res.json({ message: "User registered successfully", user_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;