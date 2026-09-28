// Critic agent: the project's core differentiator. Takes the Researcher's
// claims and cross-checks each one against the actual per-file evidence
// (imports/exports/summaries) - never invents claims, only verifies or
// rejects the ones it's given, with a stated reason either way.

import { generateJSON } from "../services/geminiClient.js";
import { settings } from "../config.js";
import { CRITIC_SYSTEM_PROMPT, buildCriticUserPrompt } from "./prompts/criticPrompt.js";

export async function runCritic(claims, rawFileSummaries) {
  if (claims.length === 0) {
    return { claims: [], verifiedCount: 0, totalCount: 0 };
  }

  // Only pass evidence for files actually cited, to keep the prompt lean.
  const citedPaths = new Set(claims.flatMap((c) => c.evidence_files || []));
  const relevantEvidence = rawFileSummaries.filter((s) => citedPaths.has(s.path));

  const userPrompt = buildCriticUserPrompt(claims, relevantEvidence);
  const result = await generateJSON(settings.proModel, CRITIC_SYSTEM_PROMPT, userPrompt);

  const verdicts = result.claims || [];
  const verifiedCount = verdicts.filter((c) => c.verified).length;

  return { claims: verdicts, verifiedCount, totalCount: verdicts.length };
}
