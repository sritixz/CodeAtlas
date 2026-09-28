// Takes filtered files, fetches their raw content, and summarizes each one
// individually using Gemini Flash (cheap/fast model) - the "many small
// calls" half of the hierarchical summarization approach.

import { fetchRawFileContent } from "./githubClient.js";
import { generateJSON } from "./geminiClient.js";
import { settings } from "../config.js";
import { SUMMARIZE_SYSTEM_PROMPT, buildSummarizeUserPrompt } from "../agents/prompts/summarizePrompt.js";

// Cap concurrent Gemini calls - without this, an 80-file repo fires 80
// simultaneous requests, which hits rate limits and makes failures hard to debug.
const CONCURRENCY_LIMIT = 5;

async function summarizeSingleFile(owner, repo, branch, filePath) {
  const content = await fetchRawFileContent(owner, repo, branch, filePath);

  if (!content.trim()) {
    return { path: filePath, summary: "(empty file)", imports: [], exports: [] };
  }

  const userPrompt = buildSummarizeUserPrompt(filePath, content);
  try {
    return await generateJSON(settings.flashModel, SUMMARIZE_SYSTEM_PROMPT, userPrompt);
  } catch (err) {
    // One file failing shouldn't kill the whole pipeline.
    console.warn(`Failed to summarize ${filePath}:`, err.message);
    return { path: filePath, summary: "(summarization failed)", imports: [], exports: [] };
  }
}

export async function summarizeFiles(owner, repo, branch, filteredFiles) {
  const results = [];
  for (let i = 0; i < filteredFiles.length; i += CONCURRENCY_LIMIT) {
    const batch = filteredFiles.slice(i, i + CONCURRENCY_LIMIT);
    const batchResults = await Promise.all(
      batch.map((file) => summarizeSingleFile(owner, repo, branch, file.path))
    );
    results.push(...batchResults);
  }
  return results;
}
