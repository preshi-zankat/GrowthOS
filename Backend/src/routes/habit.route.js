import { Router } from "express";
import {
  createHabit,
  deleteHabit,
  getHabit,
  getHabits,
  updateHabit,
  checkInHabit,
} from "../controllers/habit.controller.js";
import { requireAuth } from "../middleware/Auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", getHabits);
router.get("/:id", getHabit);
router.post("/", createHabit);
router.patch("/:id", updateHabit);
router.delete("/:id", deleteHabit);
router.post("/:id/check-in", checkInHabit);

export default router;
