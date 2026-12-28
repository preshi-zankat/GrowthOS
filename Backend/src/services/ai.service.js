
import { ai } from "../utils/gemini.js";

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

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

  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
      });

      return response.text;

    } catch (error) {
      const isTemporary =
        error.status === 503 ||
        error.status === 429 ||
        error.status >= 500;

      console.error(
        `Gemini API attempt ${attempt} failed:`,
        error.message
      );

      if (!isTemporary || attempt === maxAttempts) {
        throw error;
      }

      await delay(attempt * 2000);
    }
  }

  throw new Error("AI service is temporarily unavailable.");
}
