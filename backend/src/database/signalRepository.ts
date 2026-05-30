import { getDatabaseSync, persistDatabase } from "./init";
import { v4 as uuidv4 } from "uuid";

export interface Signal {
  id: string;
  userId: string;
  eventId: string;
  action: string;
  category: string;
  dwellTimeSeconds: number;
  createdAt: string;
}

export interface CreateSignalInput {
  userId: string;
  eventId: string;
  action: string;
  category?: string;
  dwellTimeSeconds?: number;
}

export function insertSignal(input: CreateSignalInput): Signal {
  const db = getDatabaseSync();
  const id = uuidv4();
  const createdAt = new Date().toISOString();

  db.run(
    `INSERT INTO signals (id, userId, eventId, action, category, dwellTimeSeconds, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.userId, input.eventId, input.action, input.category || "", input.dwellTimeSeconds || 0, createdAt]
  );
  persistDatabase();

  return { id, userId: input.userId, eventId: input.eventId, action: input.action, category: input.category || "", dwellTimeSeconds: input.dwellTimeSeconds || 0, createdAt };
}

export function getSignalsByUserId(userId: string): Signal[] {
  const db = getDatabaseSync();
  const stmt = db.prepare(`SELECT * FROM signals WHERE userId = ? ORDER BY createdAt DESC`);
  stmt.bind([userId]);

  const results: Signal[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as any;
    results.push({
      id: row.id,
      userId: row.userId,
      eventId: row.eventId,
      action: row.action,
      category: row.category || "",
      dwellTimeSeconds: row.dwellTimeSeconds || 0,
      createdAt: row.createdAt,
    });
  }
  stmt.free();
  return results;
}

export function getSavedEventIds(userId: string): string[] {
  const db = getDatabaseSync();
  const stmt = db.prepare(
    `SELECT eventId, action FROM signals WHERE userId = ? AND action IN ('save', 'unsave') ORDER BY createdAt DESC`
  );
  stmt.bind([userId]);

  const seen = new Set<string>();
  const savedIds: string[] = [];

  while (stmt.step()) {
    const row = stmt.getAsObject() as any;
    if (!seen.has(row.eventId)) {
      seen.add(row.eventId);
      if (row.action === "save") {
        savedIds.push(row.eventId);
      }
    }
  }
  stmt.free();
  return savedIds;
}
