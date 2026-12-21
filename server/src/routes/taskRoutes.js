import { Router } from "express";
import { listTasks } from "../controllers/taskController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

// There is no route to change a task: only a scan can complete one
router.get("/", requireAuth, listTasks);

export default router;
