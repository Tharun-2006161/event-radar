import { Request, Response } from "express";
import {
  searchNearbyEvents,
  searchEvents,
  getEventById,
} from "../services/typesenseService";
import { generatePersonalizedFeed } from "../services/personalizationService";

// GET /api/events/nearby
export async function getNearbyEvents(req: Request, res: Response) {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    const radius = parseFloat(req.query.radius as string) || 10;
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 20;

    if (isNaN(lat) || isNaN(lon)) {
      return res.status(400).json({
        error: "Missing or invalid lat/lon query parameters",
      });
    }

    const result = await searchNearbyEvents(lat, lon, radius, page, perPage);

    const events = (result.hits || []).map((hit: any) => ({
      ...hit.document,
      geoDistanceMeters: hit.geo_distance_meters?.location,
    }));

    return res.json({
      events,
      found: result.found,
      page,
      perPage,
    });
  } catch (err) {
    console.error("Error fetching nearby events:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// GET /api/events/search
export async function searchEventsHandler(req: Request, res: Response) {
  try {
    const q = (req.query.q as string) || "";
    const category = req.query.category as string;
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 20;

    if (!q.trim()) {
      return res.status(400).json({ error: "Query parameter 'q' is required" });
    }

    const result = await searchEvents(q, category, page, perPage);

    const events = (result.hits || []).map((hit: any) => ({
      ...hit.document,
      textMatchScore: hit.text_match_info?.score,
    }));

    return res.json({
      events,
      found: result.found,
      page,
      perPage,
    });
  } catch (err) {
    console.error("Error searching events:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// GET /api/events/foryou
export async function getForYouFeed(req: Request, res: Response) {
  try {
    const userId = req.query.userId as string;
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 20;

    if (!userId) {
      return res.status(400).json({ error: "userId query parameter is required" });
    }

    const result = await generatePersonalizedFeed(userId, page, perPage);

    const events = result.events.map((se) => ({
      ...se.document,
      personalScore: se.finalScore,
      preferenceBoost: se.preferenceBoost,
      timeDecayBoost: se.timeDecayBoost,
    }));

    return res.json({
      events,
      categoryScores: result.categoryScores,
      found: result.found,
      page,
      perPage,
    });
  } catch (err) {
    console.error("Error generating For You feed:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

// GET /api/events/:id
export async function getEventDetailsHandler(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    const event = await getEventById(id);

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    return res.json({ event });
  } catch (err) {
    console.error("Error fetching event details:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
