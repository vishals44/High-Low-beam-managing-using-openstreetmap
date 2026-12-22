const db = require("../db/Pool");

module.exports = async function requireLogin(req, res, next) {
  try {
    const { user_id } = req.body;
    if (!user_id) {
      return res.status(400).json({ error: "user_id required" });
    }

    const [rows] = await db.query(
      "SELECT id FROM LoginSessions WHERE user_id = ? AND logout_time IS NULL LIMIT 1",
      [user_id]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: "User not logged in. Please login first." });
    }

    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};