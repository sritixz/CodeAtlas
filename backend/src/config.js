// Central place for all settings/env vars. Every other file imports FROM
// here - nothing else should call process.env directly. Rename an env var,
// change it in exactly one place.

import "dotenv/config";

export const settings = {
  githubToken: process.env.GITHUB_TOKEN || null,
  geminiApiKey: process.env.GEMINI_API_KEY || null,
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  port: process.env.PORT || 8000,

  // Model names are read from .env so you can change them WITHOUT editing
  // code. Google retires model names regularly (the 1.5 and 2.0 families are
  // already shut down), so hardcoding them is a trap. Before running, check
  // the current names at https://ai.google.dev/gemini-api/docs/models and
  // override FLASH_MODEL / PRO_MODEL in .env if these defaults are out of date.
  //   flashModel -> used for the many small per-file summaries (cheap/fast)
  //   proModel   -> used for synthesis, Researcher, Critic, Writer (reasoning)
  flashModel: process.env.FLASH_MODEL || "gemini-3.5-flash-lite",
  proModel: process.env.PRO_MODEL || "gemini-3.6-flash",
};
