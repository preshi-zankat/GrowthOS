import { Router } from "express";
import { createGoal, deleteGoal, getGoal, getGoals, updateGoal } from "../controllers/goal.controller.js";
import { requireAuth } from "../middleware/Auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", getGoals);
router.get("/:id", getGoal);
router.post("/", createGoal);
router.patch("/:id", updateGoal);
router.delete("/:id", deleteGoal);

export default router;
