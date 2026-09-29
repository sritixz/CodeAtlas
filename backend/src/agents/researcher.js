// Researcher agent: reads the compressed repo map and infers concrete
// features from intent signals (folder/file patterns), citing evidence.
// This is the "read the code, guess what it does" role in the pipeline.

import { generateJSON } from "../services/geminiClient.js";
import { settings } from "../config.js";
import { RESEARCH_SYSTEM_PROMPT, buildResearchUserPrompt } from "./prompts/researchPrompt.js";

export async function runResearcher(repoMap, rejectedFeedback = []) {
  const userPrompt = buildResearchUserPrompt(repoMap, rejectedFeedback);
  const result = await generateJSON(settings.proModel, RESEARCH_SYSTEM_PROMPT, userPrompt);
  return result.claims || [];
}
