import { Router } from "express";
import {
  createJournalEntry,
  deleteJournalEntry,
  getJournalEntries,
  getJournalEntry,
  updateJournalEntry,
} from "../controllers/journal.controller.js";
import { requireAuth } from "../middleware/Auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.get("/", getJournalEntries);
router.get("/:id", getJournalEntry);
router.post("/", createJournalEntry);
router.patch("/:id", updateJournalEntry);
router.delete("/:id", deleteJournalEntry);

export default router;
