import { Router } from "express";
import { getMe, login, logout, register } from "../controllers/authController.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { validateLogin, validateRegister } from "../middleware/validateAuth.js";

const router = Router();

router.post("/register", authLimiter, validateRegister, register);
router.post("/login", authLimiter, validateLogin, login);
router.post("/logout", logout);
router.get("/me", requireAuth, getMe);

export default router;
