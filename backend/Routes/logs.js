const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db/Pool");

const router = express.Router();

// POST /logs  -> login
router.post("/", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const [users] = await db.query("SELECT * FROM Users WHERE email = ?", [
      email.trim().toLowerCase(),
    ]);
    if (users.length === 0) {
      return res.status(400).json({ error: "Email does not exist" });
    }

    const user = users[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(400).json({ error: "Incorrect password" });
    }

    // close any old open session, then start a new one
    await db.query(
      "UPDATE LoginSessions SET logout_time = NOW() WHERE user_id = ? AND logout_time IS NULL",
      [user.id]
    );
    await db.query("INSERT INTO LoginSessions (user_id, login_time) VALUES (?, NOW())", [user.id]);

    res.json({ message: "Login successful", user_id: user.id, username: user.username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /logs/logout
router.post("/logout", async (req, res) => {
  try {
    const { user_id } = req.body;
    if (!user_id) {
      return res.status(400).json({ error: "user_id required" });
    }

    await db.query(
      "UPDATE LoginSessions SET logout_time = NOW() WHERE user_id = ? AND logout_time IS NULL",
      [user_id]
    );

    res.json({ message: "Logout successful" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;