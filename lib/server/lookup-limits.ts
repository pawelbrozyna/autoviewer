import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import { Redis } from "@upstash/redis";

/** Fresh registrations per IP per UTC day. Cached repeats do not count. */
export const LOOKUP_MAX_PER_IP = 30;
/** Shared ceiling so one day cannot keep calling DVSA. */
export const LOOKUP_GLOBAL_MAX_PER_DAY = 800;

export const LOOKUP_LIMIT_MESSAGE =
  "Daily check limit reached. Please try again tomorrow.";

const KEY_PREFIX = "av:lookup-limit:v1";
const STORE_PATH = path.join(process.cwd(), "data", "lookup-limits.json");

type DayStore = {
  day: string;
  global: number;
  byIp: Record<string, number>;
};

let writeChain: Promise<void> = Promise.resolve();
let redisClient: Redis | null | undefined;

function utcDayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function secondsUntilNextUtcDay(date = new Date()): number {
  const next = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + 1,
  );
  return Math.max(1, Math.ceil((next - date.getTime()) / 1000));
}

function emptyStore(day: string): DayStore {
  return { day, global: 0, byIp: {} };
}

function redisEnv() {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url, token };
}

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  const env = redisEnv();
  redisClient = env ? new Redis(env) : null;
  return redisClient;
}

function shouldUseFileStore(): boolean {
  if (redisEnv()) return false;
  if (process.env.VERCEL === "1") return false;
  return true;
}

function asCount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function safeIp(ip: string): string {
  const cleaned = ip.trim().replace(/[^\w.:%-]/g, "").slice(0, 64);
  return cleaned || "unknown";
}

async function readFileStore(): Promise<DayStore> {
  const day = utcDayKey();
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<DayStore>;
    if (parsed.day !== day) return emptyStore(day);
    return {
      day,
      global: Number(parsed.global) || 0,
      byIp: parsed.byIp && typeof parsed.byIp === "object" ? parsed.byIp : {},
    };
  } catch {
    return emptyStore(day);
  }
}

async function writeFileStore(store: DayStore): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  const tmp = `${STORE_PATH}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store), "utf8");
  await fs.rename(tmp, STORE_PATH);
}

async function tryConsumeFileStore(ip: string): Promise<boolean> {
  let allowed = false;

  writeChain = writeChain.then(async () => {
    try {
      const store = await readFileStore();
      const ipCount = store.byIp[ip] ?? 0;
      if (
        store.global >= LOOKUP_GLOBAL_MAX_PER_DAY ||
        ipCount >= LOOKUP_MAX_PER_IP
      ) {
        allowed = false;
        return;
      }
      store.global += 1;
      store.byIp[ip] = ipCount + 1;
      await writeFileStore(store);
      allowed = true;
    } catch (error) {
      console.error("Vehicle lookup limit file store update failed.", error);
      allowed = false;
    }
  });

  await writeChain;
  return allowed;
}

async function tryConsumeRedisStore(ip: string): Promise<boolean> {
  const redis = getRedis();
  if (!redis) {
    console.error(
      "Vehicle lookup limits require Upstash Redis on Vercel. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
    );
    return false;
  }

  const day = utcDayKey();
  const ttl = secondsUntilNextUtcDay();
  const globalKey = `${KEY_PREFIX}:${day}:global`;
  const ipKey = `${KEY_PREFIX}:${day}:ip:${ip}`;

  const current = await redis.mget<number[]>([globalKey, ipKey]);
  if (
    asCount(current[0]) >= LOOKUP_GLOBAL_MAX_PER_DAY ||
    asCount(current[1]) >= LOOKUP_MAX_PER_IP
  ) {
    return false;
  }

  const next = await redis
    .pipeline()
    .incr(globalKey)
    .incr(ipKey)
    .expire(globalKey, ttl)
    .expire(ipKey, ttl)
    .exec();

  const nextGlobal = asCount(next[0]);
  const nextIp = asCount(next[1]);
  if (
    nextGlobal > LOOKUP_GLOBAL_MAX_PER_DAY ||
    nextIp > LOOKUP_MAX_PER_IP
  ) {
    await redis.pipeline().decr(globalKey).decr(ipKey).exec();
    return false;
  }

  return true;
}

/**
 * Records one fresh vehicle check for this IP.
 * Returns false when the IP or global UTC-day limit is already reached.
 * Callers should skip this for cache hits and for CLI runs with no HTTP request.
 */
export async function tryConsumeVehicleLookup(ip: string): Promise<boolean> {
  const safe = safeIp(ip);
  try {
    if (shouldUseFileStore()) return await tryConsumeFileStore(safe);
    return await tryConsumeRedisStore(safe);
  } catch (error) {
    console.error("Vehicle lookup limit store update failed.", error);
    return false;
  }
}
