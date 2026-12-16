import "server-only";

import { Redis } from "@upstash/redis";
import type { VehicleLookupResult } from "@/types/vehicle";

/** Successful checks are reused so a repeat registration does not call DVSA again. */
export const LOOKUP_CACHE_TTL_SECONDS = 12 * 60 * 60;

const LOOKUP_KEY_PREFIX = "av:lookup:v1:";
const DVLA_REJECTED_KEY = "av:dvla:key-rejected";

let redisClient: Redis | null | undefined;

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

function logCacheFailure(message: string, error: unknown): void {
  console.error(message, error instanceof Error ? error.name : "Error");
}

type CachedLookup = Extract<VehicleLookupResult, { ok: true }>;

export function isCachedVehicleLookup(
  value: unknown,
  registration: string,
): value is CachedLookup {
  if (!value || typeof value !== "object") return false;
  const result = value as {
    ok?: unknown;
    data?: { summary?: { registration?: unknown } };
  };
  return (
    result.ok === true && result.data?.summary?.registration === registration
  );
}

export async function readCachedVehicleLookup(
  registration: string,
): Promise<CachedLookup | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    const value = await redis.get<unknown>(`${LOOKUP_KEY_PREFIX}${registration}`);
    return isCachedVehicleLookup(value, registration) ? value : null;
  } catch (error) {
    logCacheFailure("Vehicle lookup cache read failed.", error);
    return null;
  }
}

export async function writeCachedVehicleLookup(
  registration: string,
  result: CachedLookup,
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(`${LOOKUP_KEY_PREFIX}${registration}`, result, {
      ex: LOOKUP_CACHE_TTL_SECONDS,
    });
  } catch (error) {
    logCacheFailure("Vehicle lookup cache write failed.", error);
  }
}

/** True when a recent DVLA 401/403 is shared across serverless instances. */
export async function isDvlaKeyPaused(): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return false;
  try {
    return (await redis.get(DVLA_REJECTED_KEY)) != null;
  } catch (error) {
    logCacheFailure("DVLA pause flag read failed.", error);
    return false;
  }
}

export async function pauseDvlaKey(seconds: number): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(DVLA_REJECTED_KEY, "1", { ex: Math.max(1, Math.ceil(seconds)) });
  } catch (error) {
    logCacheFailure("DVLA pause flag write failed.", error);
  }
}
