import Chat from "../models/chat.model.js";
import Journal from "../models/journal.model.js";
import Habit from "../models/habit.model.js";
import Goal from "../models/goal.model.js";

import { generateAIResponse } from "../services/ai.service.js";

// function buildCoachResponse(question, user, userEntries = [], userHabits = [], userGoals = []) {
//   const lower = question.toLowerCase();
//   if (lower.includes("discipline")) {
//     return `Discipline is built from small, consistent habits. Start with a daily habit you can complete easily, celebrate the progress, and focus on building a strong streak rather than perfection.`;
//   }

//   if (lower.includes("analyze my habits")) {
//     const activeHabits = userHabits.length;
//     const streakHint = userHabits.filter((habit) => habit.streak >= 5).length;
//     return `You have ${activeHabits} tracked habit${activeHabits === 1 ? "" : "s"}. ${streakHint ? `${streakHint} of them have a healthy streak.` : "Try to keep your next habit streak alive for 5 days in a row."}`;
//   }

//   if (lower.includes("summarize my journal")) {
//     if (!userEntries.length) {
//       return `You haven't written any journal entries yet. Start with a short note about what went well today and what you'd like to improve.`;
//     }
//     const recent = userEntries.slice(0, 3).map((entry) => `- ${entry.title || entry.mood}: ${entry.content.slice(0, 80)}...`).join("\n");
//     return `Here is a short summary of your recent entries:\n${recent}`;
//   }

//   if (lower.includes("today's plan") || lower.includes("today plan") || lower.includes("plan for today")) {
//     const nextGoal = userGoals.find((goal) => goal.status === "active");
//     if (nextGoal) {
//       return `For today, focus on one meaningful step toward “${nextGoal.title}”. If you can complete a milestone or review your progress, that will keep momentum moving.`;
//     }
//     return `Choose one small habit or skill session today. Keep the plan simple: one focused work block, one short journal reflection, and one recovery moment.`;
//   }

//   return `I hear you. To move forward, focus on one meaningful habit, one clear goal milestone, and one journaling moment to reflect. Tell me more about what you'd like to improve.`;
// }

export async function getChats(req, res) {
  try {
    const chats = await Chat.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.json({ chats });
  } catch (error) {
    return res.status(500).json({ message: "Unable to fetch AI chat history" });
  }
}

export async function createChat(req, res) {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({
        message: "Question is required",
      });
    }

    const recentEntries = await Journal.find({
      user: req.user._id,
    })
      .sort({ entryDate: -1 })
      .limit(3);

    const recentHabits = await Habit.find({
      user: req.user._id,
    })
      .sort({ updatedAt: -1 })
      .limit(5);

    const recentGoals = await Goal.find({
      user: req.user._id,
    })
      .sort({ updatedAt: -1 })
      .limit(5);

    // Generate AI Response
    const response = await generateAIResponse(
      question,
      recentEntries,
      recentHabits,
      recentGoals
    );

    // Save Chat
    const chat = await Chat.create({
      user: req.user._id,
      question,
      response,
      metadata: {
        moods: recentEntries.map((entry) => entry.mood),
      },
    });

    return res.status(201).json({
      success: true,
      chat,
    });
  } catch (error) {
    console.error("AI Chat Error:", error);

    return res.status(500).json({
      message: "Unable to create AI chat",
    });
  }
}

export async function deleteChat(req, res) {
  try {
    const chat = await Chat.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!chat) {
      return res.status(404).json({ message: "Chat record not found" });
    }
    return res.json({ message: "Chat removed" });
  } catch (error) {
    return res.status(500).json({ message: "Unable to delete chat" });
  }
}
