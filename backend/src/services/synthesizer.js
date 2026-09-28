// Compresses the flat list of per-file summaries into a structured "repo
// map" - small enough to hand to the Researcher agent instead of dumping
// every file summary at it.
//
// Two steps: (1) programmatic grouping by top-level folder - cheap,
// deterministic, no AI; (2) ONE Gemini Pro call to turn the grouped
// summaries into a coherent overview + inferred tech stack.

import { generateJSON } from "./geminiClient.js";
import { settings } from "../config.js";
import { SYNTHESIZE_SYSTEM_PROMPT, buildSynthesizeUserPrompt } from "../agents/prompts/synthesizePrompt.js";

const CONFIG_FILENAMES = new Set([
  "package.json", "requirements.txt", "pyproject.toml", "Cargo.toml",
  "go.mod", "Dockerfile", "docker-compose.yml",
]);

function getTopLevelFolder(path) {
  const segments = path.split("/");
  return segments.length > 1 ? segments[0] : "(root)";
}

function groupSummariesByFolder(summaries) {
  const groups = {};
  for (const s of summaries) {
    const folder = getTopLevelFolder(s.path);
    if (!groups[folder]) groups[folder] = [];
    groups[folder].push(s);
  }
  return groups;
}

export async function synthesizeRepoMap(fileSummaries) {
  const configFileSummaries = fileSummaries.filter((s) => CONFIG_FILENAMES.has(s.path.split("/").pop()));
  const codeSummaries = fileSummaries.filter((s) => !CONFIG_FILENAMES.has(s.path.split("/").pop()));
  const groupedSummaries = groupSummariesByFolder(codeSummaries);

  const userPrompt = buildSynthesizeUserPrompt(groupedSummaries, configFileSummaries);
  const synthesis = await generateJSON(settings.proModel, SYNTHESIZE_SYSTEM_PROMPT, userPrompt);

  return {
    ...synthesis,
    // Critic needs to trace claims back to real evidence, not just the narrative.
    raw_file_summaries: fileSummaries,
  };
}
