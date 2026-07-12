


import "dotenv/config"

export const settings ={
githubToken : process.env.GITHUB_TOKEN || null,
geminiApiKey : procees.env.GEMINI_API_KEY || null;
redisUrl : process.env.REDIS_URL || 'redis://localhost:6379',

// Model names as config, not hardcoded strings scattered across agent files.
  flashModel: "gemini-1.5-flash",
  proModel: "gemini-1.5-pro",

}