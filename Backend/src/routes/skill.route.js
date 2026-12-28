import { Router } from "express";
import { createSkill, deleteSkill, getSkill, getSkills, updateSkill } from "../controllers/skill.controller.js";
import { requireAuth } from "../middleware/Auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", getSkills);
router.get("/:id", getSkill);
router.post("/", createSkill);
router.patch("/:id", updateSkill);
router.delete("/:id", deleteSkill);

export default router;
