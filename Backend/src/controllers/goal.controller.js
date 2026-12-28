import Goal from "../models/goal.model.js";

export async function getGoals(req, res) {
  try {
    const goals = await Goal.find({ user: req.user._id }).sort({ updatedAt: -1 });
    return res.json({ goals });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch goals" });
  }
}

export async function getGoal(req, res) {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }
    return res.json({ goal });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch goal" });
  }
}

export async function createGoal(req, res) {
  try {
    const payload = {
      ...req.body,
      user: req.user._id,
    };
    const goal = await Goal.create(payload);
    return res.status(201).json({ goal });
  } catch (error) {
    return res.status(500).json({ message: "Unable to create goal" });
  }
}

export async function updateGoal(req, res) {
  try {
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }
    return res.json({ goal });
  } catch (error) {
    return res.status(500).json({ message: "Unable to update goal" });
  }
}

export async function deleteGoal(req, res) {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }
    return res.json({ message: "Goal removed" });
  } catch (error) {
    return res.status(500).json({ message: "Unable to delete goal" });
  }
}
