import { Router } from "express";
import { setTrackedProfile } from "../controllers/trackedProfileController.js";
import { profileLimiter } from "../middleware/rateLimit.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { validateTrackedProfile } from "../middleware/validateUsername.js";

const router = Router();

router.put("/", requireAuth, profileLimiter, validateTrackedProfile, setTrackedProfile);

export default router;
