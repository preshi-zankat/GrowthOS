import { Router } from "express";
import {
  createFocusSession,
  deleteFocusSession,
  getFocusSession,
  getFocusSessions,
  updateFocusSession,
} from "../controllers/focus.controller.js";
import { requireAuth } from "../middleware/Auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", getFocusSessions);
router.get("/:id", getFocusSession);
router.post("/", createFocusSession);
router.patch("/:id", updateFocusSession);
router.delete("/:id", deleteFocusSession);

export default router;
