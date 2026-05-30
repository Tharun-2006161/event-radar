import express from "express";
import cors from "cors";
import { config } from "./config";
import { getDatabase, closeDatabase } from "./database/init";
import { ensureCollection } from "./services/typesenseService";
import eventsRouter from "./routes/events";
import signalsRouter from "./routes/signals";

const app = express();

// ─── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ─── Health Check ───────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "evently-api", timestamp: new Date().toISOString() });
});

// ─── Routes ─────────────────────────────────────────────────
app.use("/api/events", eventsRouter);
app.use("/api/signals", signalsRouter);

// ─── 404 Handler ────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// ─── Startup ────────────────────────────────────────────────
async function start() {
  try {
    // Initialize database (async for sql.js)
    await getDatabase();
    console.log("📦 SQLite database connected");

    // Initialize Typesense collection
    await ensureCollection();
    console.log("🔍 Typesense collection ready");

    app.listen(config.port, () => {
      console.log(`\n🚀 Evently API running on http://localhost:${config.port}\n`);
      console.log("  Routes:");
      console.log("  ├── GET  /health");
      console.log("  ├── GET  /api/events/nearby?lat=&lon=&radius=");
      console.log("  ├── GET  /api/events/search?q=");
      console.log("  ├── GET  /api/events/foryou?userId=");
      console.log("  ├── GET  /api/events/:id");
      console.log("  └── POST /api/signals");
      console.log("");
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
}

// ─── Graceful Shutdown ──────────────────────────────────────
process.on("SIGINT", () => {
  console.log("\n🛑 Shutting down...");
  closeDatabase();
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\n🛑 Shutting down...");
  closeDatabase();
  process.exit(0);
});

start();
