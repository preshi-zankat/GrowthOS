import Habit from "../models/habit.model.js";

function normalizeDate(date) {
  return new Date(date).toISOString().slice(0, 10);
}

export async function getHabits(req, res) {
  try {
    const habits = await Habit.find({ user: req.user._id }).sort({ updatedAt: -1 });
    return res.json({ habits });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch habits" });
  }
}

export async function getHabit(req, res) {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }
    return res.json({ habit });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch habit" });
  }
}

export async function createHabit(req, res) {
  try {
    const payload = {
      ...req.body,
      user: req.user._id,
    };
    const habit = await Habit.create(payload);
    return res.status(201).json({ habit });
  } catch (error) {
    return res.status(500).json({ message: "Unable to create habit" });
  }
}

export async function updateHabit(req, res) {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }
    return res.json({ habit });
  } catch (error) {
    return res.status(500).json({ message: "Unable to update habit" });
  }
}

export async function deleteHabit(req, res) {
  try {
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }
    return res.json({ message: "Habit removed" });
  } catch (error) {
    return res.status(500).json({ message: "Unable to delete habit" });
  }
}

export async function checkInHabit(req, res) {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    const today = normalizeDate(new Date());
    const existing = habit.completedDates.map(normalizeDate);
    const completedToday = existing.includes(today);

    if (completedToday) {
      habit.completedDates = habit.completedDates.filter((date) => normalizeDate(date) !== today);
    } else {
      habit.completedDates.push(new Date());
    }

    const uniqueDateStrings = [...new Set(habit.completedDates.map(normalizeDate))].sort();
    habit.completedDates = uniqueDateStrings.map((date) => new Date(date));
    habit.completionRate = Math.min(100, Math.round((uniqueDateStrings.length / 30) * 100));

    // Count the current streak of consecutive days ending today (or yesterday,
    // so an unchecked "today" doesn't zero out an otherwise live streak).
    let streak = 0;
    const dateSet = new Set(uniqueDateStrings);
    let cursor = new Date();
    if (!dateSet.has(normalizeDate(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (dateSet.has(normalizeDate(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    habit.streak = streak;
    await habit.save();

    return res.json({ habit });
  } catch (error) {
    return res.status(500).json({ message: "Unable to update habit check-in" });
  }
}