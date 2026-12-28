import Habit from "../models/habit.model.js";
import Goal from "../models/goal.model.js";
import Skill from "../models/skill.model.js";
import Journal from "../models/journal.model.js";
import FocusSession from "../models/focus.model.js";

function buildDateBuckets(days) {
  const now = new Date();
  return Array.from({ length: days }).map((_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() - (days - 1 - index));
    return date;
  });
}

function normalizeDay(date) {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized.toISOString().slice(0, 10);
}

export async function getAnalytics(req, res) {
  try {
    const [habits, goals, skills, journals, focusSessions] = await Promise.all([
      Habit.find({ user: req.user._id }),
      Goal.find({ user: req.user._id }),
      Skill.find({ user: req.user._id }),
      Journal.find({ user: req.user._id }),
      FocusSession.find({ user: req.user._id }),
    ]);

    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    const weeklyFocus = buildDateBuckets(7).map((date) => ({
      day: date.toLocaleDateString(undefined, { weekday: "short" }),
      hours: 0,
    }));

    const monthlyFocus = buildDateBuckets(30).map((date) => ({
      day: date.getDate(),
      hours: 0,
    }));

    const focusMap = {};
    focusSessions.forEach((session) => {
      if (!session.endedAt) return;
      const dayKey = normalizeDay(session.endedAt);
      focusMap[dayKey] = (focusMap[dayKey] || 0) + session.duration / 60;
    });

    weeklyFocus.forEach((item) => {
      const matching = Object.entries(focusMap).find(([key]) => {
        const keyDate = new Date(key);
        return keyDate.toLocaleDateString(undefined, { weekday: "short" }) === item.day;
      });
      item.hours = matching ? focusMap[matching[0]] : 0;
    });

    monthlyFocus.forEach((item) => {
      const matching = Object.entries(focusMap).find(([key]) => {
        const keyDate = new Date(key);
        return keyDate.getDate() === item.day;
      });
      item.hours = matching ? focusMap[matching[0]] : 0;
    });

    const completedHabits = habits.filter((habit) => habit.completedDates.some((date) => normalizeDay(date) === normalizeDay(today))).length;
    const currentStreak = habits.reduce((max, habit) => Math.max(max, habit.streak || 0), 0);
    const goalsProgress = goals.length ? Math.round(goals.reduce((sum, item) => sum + (item.progress || 0), 0) / goals.length) : 0;
    const skillProgress = skills.length ? Math.round(skills.reduce((sum, item) => sum + (item.progress || 0), 0) / skills.length) : 0;

    const journalFrequency = journals.length;

    const recentActivity = [
      ...habits.slice(0, 2).map((item) => ({
        type: "Habit",
        title: `Habit updated: ${item.title}`,
        date: item.updatedAt,
      })),
      ...goals.slice(0, 2).map((item) => ({
        type: "Goal",
        title: `Goal progress: ${item.title}`,
        date: item.updatedAt,
      })),
      ...focusSessions.slice(0, 2).map((item) => ({
        type: "Focus",
        title: `Focus session: ${item.duration} minutes`,
        date: item.createdAt,
      })),
    ]
      .sort((a, b) => b.date - a.date)
      .slice(0, 5)
      .map((item) => ({ ...item, date: item.date.toISOString() }));

    return res.json({
      overview: {
        totalHabits: habits.length,
        completedToday: completedHabits,
        currentStreak,
        goalsProgress,
        skillsInProgress: skills.filter((skill) => skill.status === "active").length,
        journalEntries: journals.length,
        focusHoursThisWeek: weeklyFocus.reduce((sum, item) => sum + item.hours, 0),
      },
      charts: {
        weeklyFocus,
        monthlyFocus,
      },
      progress: {
        goalProgress: goalsProgress,
        skillProgress,
      },
      recentActivity,
      journalFrequency,
    });
  } catch (error) {
    return res.status(500).json({ message: "Unable to generate analytics" });
  }
}
