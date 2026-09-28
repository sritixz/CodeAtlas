// Central place for all settings/env vars. Everything else imports FROM here -
// nothing else should call process.env directly. Rename an env var, change it
// in exactly one place.


import "dotenv/config"

export const settings = {
  githubToken: process.env.GITHUB_TOKEN || null,
  geminiApiKey: procees.env.GEMINI_API_KEY || null;
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
   port: process.env.PORT || 8000,

  // Model names as config, not hardcoded strings scattered across agent files.
  flashModel: "gemini-1.5-flash",
  proModel: "gemini-1.5-pro",

}