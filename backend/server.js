require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./db/Pool");


const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.send("Beam backend is running"));

app.use("/users", require("./Routes/users"));
app.use("/logs", require("./Routes/logs"));
app.use("/analyze", require("./Routes/analyze"));
app.use("/manual", require("./Routes/manual"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", async () => {
  console.log(`Server running on port ${PORT}`);
  try {
    await db.query("SELECT 1");
    console.log("MySQL connected");
  } catch (err) {
    console.error("MySQL connection failed:", err.code || err.message);
  }
});