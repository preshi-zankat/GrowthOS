import Journal from "../models/journal.model.js";

export async function getJournalEntries(req, res) {
  try {
    const entries = await Journal.find({ user: req.user._id }).sort({ entryDate: -1, updatedAt: -1 });
    return res.json({ entries });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch journal entries" });
  }
}

export async function getJournalEntry(req, res) {
  try {
    const entry = await Journal.findOne({ _id: req.params.id, user: req.user._id });
    if (!entry) {
      return res.status(404).json({ message: "Journal entry not found" });
    }
    return res.json({ entry });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch journal entry" });
  }
}

export async function createJournalEntry(req, res) {
  try {
    const payload = {
      ...req.body,
      user: req.user._id,
    };
    const entry = await Journal.create(payload);
    return res.status(201).json({ entry });
  } catch (error) {
    return res.status(500).json({ message: "Unable to create journal entry" });
  }
}

export async function updateJournalEntry(req, res) {
  try {
    const entry = await Journal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );
    if (!entry) {
      return res.status(404).json({ message: "Journal entry not found" });
    }
    return res.json({ entry });
  } catch (error) {
    return res.status(500).json({ message: "Unable to update journal entry" });
  }
}

export async function deleteJournalEntry(req, res) {
  try {
    const entry = await Journal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!entry) {
      return res.status(404).json({ message: "Journal entry not found" });
    }
    return res.json({ message: "Journal entry deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Unable to delete journal entry" });
  }
}
