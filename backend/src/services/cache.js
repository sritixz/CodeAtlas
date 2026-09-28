// Caching keyed by the GitHub tree sha (not commit sha) - it changes
// whenever ANY file content changes, so it's a perfect natural
// cache-invalidation key: same code = same sha = safe to reuse the result.
//
// Designed to FAIL SOFT: if Redis isn't running, the app still works,
// just without caching - it never crashes because caching is missing.

import Redis from "ioredis";
import { settings } from "../config.js";

let redisClient = null;
let redisAvailable = false;

function getClient() {
  if (redisClient) return redisClient;

  redisClient = new Redis(settings.redisUrl, {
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

  redisClient.connect().catch(() => {
    console.warn("Redis not available at startup - running without cache");
  });

  return redisClient;
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 1 week - a repo map is expensive to regenerate

export async function getCached(key) {
  if (!redisAvailable) return null;
  try {
    const raw = await getClient().get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn(`Cache read failed for ${key}:`, err.message);
    return null;
  }
}

export async function setCached(key, value, ttlSeconds = DEFAULT_TTL_SECONDS) {
  if (!redisAvailable) return;
  try {
    await getClient().set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch (err) {
    console.warn(`Cache write failed for ${key}:`, err.message);
  }
}

export function repoCacheKey(owner, repo, treeSha) {
  return `readme-gen:${owner}:${repo}:${treeSha}`;
}
