const express = require("express");
const db = require("../db/Pool");
const requireLogin = require("../middleware/requireLogin");
const decideBeam = require("../services/beamLogic");
const { getTags } = require("../services/overpass");

const router = express.Router();

// POST /analyze
router.post("/", requireLogin, async (req, res) => {
  try {
    const { user_id, latitude, longitude } = req.body;

    if (isNaN(parseFloat(latitude)) || isNaN(parseFloat(longitude))) {
      return res.status(400).json({ error: "latitude and longitude required" });
    }

    // 1. Is manual override still active?
    const [active] = await db.query(
      "SELECT id FROM Users WHERE id = ? AND mode = 'MANUAL' AND override_until > NOW()",
      [user_id]
    );
    if (active.length > 0) {
      return res.json({ beam: "LOW", reason: "Manual override active (cooldown)" });
    }

    // 2. If manual time is over, go back to AUTO
    await db.query(
      `UPDATE Users SET mode = 'AUTO', manual_ended_at = NOW()
       WHERE id = ? AND mode = 'MANUAL' AND override_until <= NOW()`,
      [user_id]
    );

    // 3. Ask OpenStreetMap
    let tags = null;
    let decision;
    try {
      tags = await getTags(latitude, longitude);
      decision = decideBeam(tags);
    } catch (e) {
         console.error("Overpass error:", e.response?.status, e.code, e.message);
      decision = { beam: "LOW", reason: "Map service unavailable" };
    }

    // 4. Save decision
    const locationType = tags?.name || tags?.highway || tags?.landuse || "unknown";
    const [result] = await db.query(
      `INSERT INTO Decisions (user_id, latitude, longitude, location_type, beam_suggested, api_response)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user_id, latitude, longitude, locationType, decision.beam, decision.reason]
    );

    res.json({
      decision_id: result.insertId,
      place_name: tags?.name || "Unnamed road",
      road_type: tags?.highway || tags?.landuse || "unknown",
      beam: decision.beam,
      reason: decision.reason,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;