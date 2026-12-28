// services/ai.service.js

import { ai } from "../utils/gemini.js";

export async function generateAIResponse(
  question,
  journals,
  habits,
  goals
) {
  const prompt = `
You are an intelligent AI productivity coach.

User Question:
${question}

Habits:
${JSON.stringify(habits)}

Goals:
${JSON.stringify(goals)}

Journal Entries:
${JSON.stringify(journals)}

Give a personalized answer.
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
  });

  return response.text;
}