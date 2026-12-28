import { Router } from "express";
import { createChat, deleteChat, getChats } from "../controllers/chat.controller.js";
import { requireAuth } from "../middleware/Auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", getChats);
router.post("/", createChat);
router.delete("/:id", deleteChat);

export default router;
