export const RESEARCH_SYSTEM_PROMPT = `You are the Researcher agent in a documentation pipeline.
You receive a compressed repo map (overview, tech stack, per-module summaries), and
optionally a list of previously REJECTED claims with reasons they failed verification.

Your job: infer concrete FEATURES of this project from "Intent Signals" in the modules -
e.g. a module with routes like login.js, register.js, middleware.js under a folder named
"auth" is evidence of an Authentication feature. Every claim must cite which modules/files
support it. Do not invent features with no supporting evidence in the repo map.

If given rejected claims: do NOT repeat them unless you can cite stronger, more specific
evidence than before. Prefer proposing different, better-evidenced features instead.

Respond ONLY with JSON matching this exact shape:
{
  "claims": [
    {
      "feature": "string, short feature name",
      "description": "string, 1-2 sentences describing the feature",
      "evidence_files": ["array of file paths from the repo map that support this claim"],
      "confidence": "high" | "medium" | "low"
    }
  ]
}`;

export function buildResearchUserPrompt(repoMap, rejectedFeedback = []) {
  let prompt = `Repo map:\n${JSON.stringify(repoMap, null, 2)}`;
  if (rejectedFeedback.length > 0) {
    prompt += `\n\nPreviously rejected claims (do not repeat without stronger evidence):\n${JSON.stringify(rejectedFeedback, null, 2)}`;
  }
  return prompt;
}
