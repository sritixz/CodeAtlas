// Generic wrapper around the Gemini SDK. The summarizer and every agent
// (Researcher, Critic, Writer) call THIS, not the SDK directly - one place
// to handle JSON parsing, errors, and model selection.

import { GoogleGenerativeAI } from "@google/generative-ai";
import { settings } from "../config.js";

if (!settings.geminiApiKey) {
  console.warn("GEMINI_API_KEY not set - AI calls will fail until you add it to .env");
}

const genAI = new GoogleGenerativeAI(settings.geminiApiKey || "");

/**
 * Calls Gemini and expects/parses a JSON response.
 * @param {string} modelName - settings.flashModel or settings.proModel
 * @param {string} systemPrompt - the agent's persistent role/instructions
 * @param {string} userPrompt - the specific input for this call
 */
export async function generateJSON(modelName, systemPrompt, userPrompt) {
  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: systemPrompt,
    generationConfig: { responseMimeType: "application/json" },
  });

  const result = await model.generateContent(userPrompt);
  const text = result.response.text();

  try {
    return JSON.parse(text);
  } catch (err) {
    // Surfacing the raw text makes debugging far faster than a bare parse error.
    throw new Error(`Gemini returned invalid JSON: ${err.message}\nRaw response: ${text.slice(0, 500)}`);
  }
}
