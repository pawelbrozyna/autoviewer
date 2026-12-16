/**
 * Lookup cache behaviour when Redis is not configured.
 * Run: node --conditions=react-server --import tsx lib/server/vehicle-lookup-cache.test.ts
 */
import assert from "node:assert/strict";

for (const name of [
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
]) {
  delete process.env[name];
}

async function main() {
  const {
    isCachedVehicleLookup,
    isDvlaKeyPaused,
    readCachedVehicleLookup,
    writeCachedVehicleLookup,
    LOOKUP_CACHE_TTL_SECONDS,
  } = await import("./vehicle-lookup-cache");

  assert.equal(LOOKUP_CACHE_TTL_SECONDS, 12 * 60 * 60);
  assert.equal(await readCachedVehicleLookup("AB12CDE"), null);
  assert.equal(await isDvlaKeyPaused(), false);
  await writeCachedVehicleLookup("AB12CDE", {
    ok: true,
    data: { summary: { registration: "AB12CDE" } },
  } as never);
  assert.equal(await readCachedVehicleLookup("AB12CDE"), null);

  assert.equal(
    isCachedVehicleLookup(
      { ok: true, data: { summary: { registration: "AB12CDE" } } },
      "AB12CDE",
    ),
    true,
  );
  assert.equal(
    isCachedVehicleLookup(
      { ok: true, data: { summary: { registration: "OTHER" } } },
      "AB12CDE",
    ),
    false,
  );
  assert.equal(isCachedVehicleLookup({ ok: false }, "AB12CDE"), false);

  console.log("Vehicle lookup cache tests passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
