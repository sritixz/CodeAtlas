// Caching keyed by the GitHub tree sha (not commit sha) - it changes
// whenever ANY file content changes, so it's a perfect natural
// cache-invalidation key: same code = same sha = safe to reuse the result.
//
// Designed to FAIL SOFT: if Redis isn't running, the app still works,
// just without caching - it never crashes because caching is missing.

import Redis from "ioredis";
import { settings } from "../config.js";

let redisAvailable = false;

const redisClient = new Redis(settings.redisUrl, {
  maxRetriesPerRequest: 1,
  retryStrategy: () => null, // don't retry forever and spam errors if Redis isn't there
  lazyConnect: true,
});

redisClient.on("error", (err) => {
  if (redisAvailable) console.warn("Redis connection lost, continuing without cache:", err.message);
  redisAvailable = false;
});
redisClient.on("connect", () => {
  redisAvailable = true;
  console.log("Redis connected - caching enabled");
});

// Connection is kicked off HERE, unconditionally, at module load time - not
// deferred behind the redisAvailable check inside getCached/setCached. An
// earlier version made that mistake: it called .connect() only from inside
// a function that itself only ran if redisAvailable was already true, which
// it never was on the first call. That meant .connect() was never invoked,
// so the flag never flipped, so caching silently never worked even with a
// healthy Redis instance. Initiating the connection unconditionally here
// avoids that trap entirely.
redisClient.connect().catch(() => {
  console.warn("Redis not available at startup - running without cache");
});

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 1 week - a repo map is expensive to regenerate

export async function getCached(key) {
  if (!redisAvailable) return null;
  try {
    const raw = await redisClient.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn(`Cache read failed for ${key}:`, err.message);
    return null;
  }
}

export async function setCached(key, value, ttlSeconds = DEFAULT_TTL_SECONDS) {
  if (!redisAvailable) return;
  try {
    await redisClient.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch (err) {
    console.warn(`Cache write failed for ${key}:`, err.message);
  }
}

export function repoCacheKey(owner, repo, treeSha) {
  return `readme-gen:${owner}:${repo}:${treeSha}`;
}
