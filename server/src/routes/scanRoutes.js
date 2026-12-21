import { Router } from "express";
import { createScan, getScan, listScans } from "../controllers/scanController.js";
import { scanSaveLimiter } from "../middleware/rateLimit.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.use(requireAuth);
router.post("/", scanSaveLimiter, createScan);
router.get("/", listScans);
router.get("/:id", getScan);

export default router;
