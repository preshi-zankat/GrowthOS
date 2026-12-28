import FocusSession from "../models/focus.model.js";

export async function getFocusSessions(req, res) {
  try {
    const sessions = await FocusSession.find({ user: req.user._id }).sort({ startedAt: -1 });
    return res.json({ sessions });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch focus sessions" });
  }
}

export async function getFocusSession(req, res) {
  try {
    const session = await FocusSession.findOne({ _id: req.params.id, user: req.user._id });
    if (!session) {
      return res.status(404).json({ message: "Focus session not found" });
    }
    return res.json({ session });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch focus session" });
  }
}

export async function createFocusSession(req, res) {
  try {
    const payload = {
      ...req.body,
      user: req.user._id,
    };
    const session = await FocusSession.create(payload);
    return res.status(201).json({ session });
  } catch (error) {
    return res.status(500).json({ message: "Unable to create focus session" });
  }
}

export async function updateFocusSession(req, res) {
  try {
    const session = await FocusSession.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );
    if (!session) {
      return res.status(404).json({ message: "Focus session not found" });
    }
    return res.json({ session });
  } catch (error) {
    return res.status(500).json({ message: "Unable to update focus session" });
  }
}

export async function deleteFocusSession(req, res) {
  try {
    const session = await FocusSession.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!session) {
      return res.status(404).json({ message: "Focus session not found" });
    }
    return res.json({ message: "Focus session deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Unable to delete focus session" });
  }
}
