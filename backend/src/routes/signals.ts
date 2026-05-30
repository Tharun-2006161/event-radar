import { Router } from "express";
import { recordSignal } from "../controllers/signalsController";

const router = Router();

// POST /api/signals
router.post("/", recordSignal);

export default router;
