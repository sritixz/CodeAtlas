// Writer agent: takes ONLY verified claims (never unverified ones) and
// produces the final polished README.md content.

import { generateJSON } from "../services/geminiClient.js";
import { settings } from "../config.js";
import { WRITER_SYSTEM_PROMPT, buildWriterUserPrompt } from "./prompts/writerPrompt.js";

export async function runWriter(overview, techStack, verifiedClaims) {
  const userPrompt = buildWriterUserPrompt(overview, techStack, verifiedClaims);
  const result = await generateJSON(settings.proModel, WRITER_SYSTEM_PROMPT, userPrompt);
  return result.readme_markdown || "";
}
