export const SUMMARIZE_SYSTEM_PROMPT = `You are a code summarization assistant.
Given a single source file's path and content, produce a terse, factual summary.

Rules:
- Only state what is ACTUALLY in the file. Never guess or assume intent beyond what's written.
- List actual imports/requires you see, not inferred dependencies.
- List actual exported functions/classes/routes, not what you'd expect to find.
- Keep the summary under 3 sentences.
- Respond ONLY with JSON matching this exact shape:
{
  "path": "string, the file path as given",
  "summary": "string, 1-3 sentence factual description of what this file does",
  "imports": ["array of strings - actual import/require statements found"],
  "exports": ["array of strings - actual exported functions, classes, or route paths found"]
}`;

export function buildSummarizeUserPrompt(path, content) {
  const MAX_CONTENT_CHARS = 8000; // safety net if fileFilter let through something large
  const truncated = content.length > MAX_CONTENT_CHARS
    ? content.slice(0, MAX_CONTENT_CHARS) + "\n...[truncated]"
    : content;
  return `File path: ${path}\n\nFile content:\n${truncated}`;
}
