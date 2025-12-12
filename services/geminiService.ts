import { GoogleGenAI } from "@google/genai";

// Initialize the client.
// The API key is injected by Vite during the build process via `vite.config.ts`.
// It maps the Render Environment Variable `API_KEY` to `process.env.API_KEY`.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Analyzes the user's response based on the selected level's system prompt.
 * 
 * @param userAnswer The text input from the user.
 * @param systemPrompt The role and criteria for the AI.
 * @returns The AI generated feedback in Markdown format.
 */
export const analyzeResponse = async (userAnswer: string, systemPrompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash', 
      contents: userAnswer,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7, 
      }
    });

    if (response.text) {
      return response.text;
    } else {
      throw new Error("AI returned an empty response.");
    }
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("분석 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
  }
};