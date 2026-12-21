import { Router } from "express";
import { getProfile } from "../controllers/profileController.js";
import { profileLimiter } from "../middleware/rateLimit.js";
import { validateUsername } from "../middleware/validateUsername.js";

const router = Router();

router.get("/:username", profileLimiter, validateUsername, getProfile);

export default router;
