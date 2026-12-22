const express = require("express");
const db = require("../db/Pool");
const requireLogin = require("../middleware/requireLogin");

const router = express.Router();

const OVERRIDE_MINUTES = 2;

// POST /manual  -> switch to manual for a short time
router.post("/", requireLogin, async (req, res) => {
  try {
    const { user_id } = req.body;

    const start = new Date();
    const until = new Date(start.getTime() + OVERRIDE_MINUTES * 60 * 1000);

    await db.query(
      `UPDATE Users
       SET mode = 'MANUAL', manual_started_at = ?, override_until = ?, manual_ended_at = NULL
       WHERE id = ?`,
      [start, until, user_id]
    );

    res.json({
      message: "Manual override activated",
      manual_started_at: start.toISOString(),
      override_until: until.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;