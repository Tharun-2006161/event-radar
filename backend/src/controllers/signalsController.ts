import { Request, Response } from "express";
import { insertSignal } from "../database/signalRepository";
import { getEventById } from "../services/typesenseService";

// POST /api/signals
export async function recordSignal(req: Request, res: Response) {
  try {
    const { userId, eventId, action, metadata } = req.body;

    if (!userId || !eventId || !action) {
      return res.status(400).json({
        error: "Missing required fields: userId, eventId, action",
      });
    }

    const validActions = ["view", "save", "unsave", "click"];
    if (!validActions.includes(action)) {
      return res.status(400).json({
        error: `Invalid action. Must be one of: ${validActions.join(", ")}`,
      });
    }

    // Fetch category from event for preference tracking
    let category = metadata?.category || "";
    if (!category) {
      try {
        const event = await getEventById(eventId);
        if (event && typeof event === "object" && "category" in event) {
          category = (event as any).category || "";
        }
      } catch {
        // Non-critical — proceed without category
      }
    }

    const signal = insertSignal({
      userId,
      eventId,
      action,
      category,
      dwellTimeSeconds: metadata?.dwellTimeSeconds || 0,
    });

    return res.status(202).json({
      status: "accepted",
      signalId: signal.id,
    });
  } catch (err) {
    console.error("Error recording signal:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
