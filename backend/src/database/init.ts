import initSqlJs, { Database as SqlJsDatabase } from "sql.js";
import path from "path";
import fs from "fs";
import { config } from "../config";

let db: SqlJsDatabase | null = null;
let dbPath: string;
let saveTimer: ReturnType<typeof setInterval> | null = null;

export async function getDatabase(): Promise<SqlJsDatabase> {
  if (db) return db;

  const SQL = await initSqlJs();
  dbPath = path.resolve(config.databaseUrl);
  const dir = path.dirname(dbPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Load existing db file or create new
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  initializeTables(db);

  // Auto-save to disk every 5 seconds
  saveTimer = setInterval(() => persistDatabase(), 5000);

  return db;
}

function initializeTables(database: SqlJsDatabase): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS signals (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      eventId TEXT NOT NULL,
      action TEXT NOT NULL,
      category TEXT DEFAULT '',
      dwellTimeSeconds REAL DEFAULT 0,
      createdAt TEXT NOT NULL
    )
  `);
  database.run(`CREATE INDEX IF NOT EXISTS idx_signals_userId ON signals(userId)`);
  database.run(`CREATE INDEX IF NOT EXISTS idx_signals_eventId ON signals(eventId)`);
  database.run(`CREATE INDEX IF NOT EXISTS idx_signals_action ON signals(action)`);
  database.run(`CREATE INDEX IF NOT EXISTS idx_signals_category ON signals(category)`);
  database.run(`CREATE INDEX IF NOT EXISTS idx_signals_createdAt ON signals(createdAt)`);

  persistDatabase();
  console.log("✅ Database initialized — signals table ready");
}

export function persistDatabase(): void {
  if (db && dbPath) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

export function closeDatabase(): void {
  if (saveTimer) {
    clearInterval(saveTimer);
    saveTimer = null;
  }
  if (db) {
    persistDatabase();
    db.close();
    db = null;
  }
}

export function getDatabaseSync(): SqlJsDatabase {
  if (!db) throw new Error("Database not initialized. Call getDatabase() first.");
  return db;
}
