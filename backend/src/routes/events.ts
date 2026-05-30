import { Router } from "express";
import {
  getNearbyEvents,
  searchEventsHandler,
  getForYouFeed,
  getEventDetailsHandler,
} from "../controllers/eventsController";

const router = Router();

// GET /api/events/nearby?lat=&lon=&radius=&page=&perPage=
router.get("/nearby", getNearbyEvents);

// GET /api/events/search?q=&category=&page=&perPage=
router.get("/search", searchEventsHandler);

// GET /api/events/foryou?userId=&page=&perPage=
router.get("/foryou", getForYouFeed);

// GET /api/events/:id
router.get("/:id", getEventDetailsHandler);

export default router;
