// 🌾 Smart Agriculture Server with AI Recommendations

const express = require("express");
const app = express();
const http = require("http");
const server = http.createServer(app);
const io = require("socket.io")(server);
const cors = require("cors");
const Database = require("better-sqlite3");

const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Database setup
const db = new Database("smart_agri.db");
db.prepare(`
  CREATE TABLE IF NOT EXISTS sensor_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    temperature REAL,
    humidity REAL,
    soil INTEGER,
    ts DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`).run();

// 🧠 AI-based Advice Function
function getAdvice({ temperature: t, humidity: h, soil: s }) {
  const rec = [];

  // Soil condition
  if (s < 30) rec.push("⚠️ Soil too dry — irrigate soon.");
  else if (s > 70) rec.push("⚠️ Soil too wet — reduce watering.");
  else rec.push("✅ Soil moisture is optimal.");

  // Temperature condition
  if (t > 35) rec.push("🔥 High temperature — heat stress risk.");
  else if (t < 12) rec.push("❄️ Low temperature — cold stress risk.");

  // Humidity condition
  if (h > 80) rec.push("🌿 High humidity — fungal risk.");
  else if (h < 30) rec.push("💨 Low humidity — transpiration stress.");

  // -----------------------------
  // 🌾 AI Crop & Disease Prediction
  // -----------------------------
  let cropHint = "";
  let diseaseHint = "";
  let aiAdvice = "";

  if (t >= 25 && t <= 35 && h >= 60 && s >= 50) {
    cropHint = "Rice, Sugarcane";
    diseaseHint = h > 80 ? "High fungal risk (Root rot, Leaf spot)" : "Low fungal risk";
    aiAdvice = "Ideal for water-loving crops. Avoid over-irrigation.";
  } 
  else if (t >= 20 && t <= 30 && h >= 40 && h <= 70 && s >= 30 && s <= 60) {
    cropHint = "Maize, Tomato, Vegetables";
    diseaseHint = h > 75 ? "Mild fungal risk" : "No major risk";
    aiAdvice = "Good conditions for cereal and vegetable crops.";
  } 
  else if (t >= 15 && t <= 25 && s < 40) {
    cropHint = "Groundnut, Millet, Pulses";
    diseaseHint = "Low disease risk";
    aiAdvice = "Prefer drought-resistant crops.";
  } 
  else if (t >= 10 && t <= 20 && h < 50) {
    cropHint = "Wheat, Mustard, Barley";
    diseaseHint = "Cold-resistant crops preferred.";
    aiAdvice = "Suitable for winter crops. Avoid waterlogging.";
  } 
  else {
    cropHint = "Mixed or Uncertain";
    diseaseHint = "Check manually — unstable conditions.";
    aiAdvice = "Monitor field closely for stress or pests.";
  }

  return {
    recommendation: rec.join(" "),
    cropHint,
    diseaseHint,
    aiAdvice
  };
}

// 🌡️ API route for sensor data input
app.post("/api/readings", (req, res) => {
  const { temperature, humidity, soil } = req.body;
  if (temperature == null || humidity == null || soil == null) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const stmt = db.prepare("INSERT INTO sensor_data (temperature, humidity, soil) VALUES (?, ?, ?)");
  stmt.run(temperature, humidity, soil);

  const data = { temperature, humidity, soil, ts: new Date().toISOString(), ...getAdvice({ temperature, humidity, soil }) };
  io.emit("reading", data);

  res.json({ status: "ok", data });
});

// 🌾 Latest data
app.get("/api/latest", (req, res) => {
  const row = db.prepare("SELECT * FROM sensor_data ORDER BY id DESC LIMIT 1").get();
  if (!row) return res.json({});
  res.json({ ...row, ...getAdvice(row) });
});

// 🧾 History data (for charts)
app.get("/api/history", (req, res) => {
  const n = parseInt(req.query.n) || 10;
  const rows = db.prepare("SELECT * FROM sensor_data ORDER BY id DESC LIMIT ?").all(n);
  res.json(rows.reverse());
});

// 🧠 Socket connection
io.on("connection", (socket) => {
  console.log("📡 Client connected");
  socket.on("disconnect", () => console.log("❌ Client disconnected"));
});

// 🚀 Auto-port handling
server.listen(PORT, () => {
  console.log(`🌾 Smart-Agri server running at http://localhost:${PORT}`);
}).on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.log(`⚠️ Port ${PORT} busy, trying ${PORT + 1}...`);
    server.listen(PORT + 1);
  } else {
    console.error("❌ Server error:", err);
  }
});
