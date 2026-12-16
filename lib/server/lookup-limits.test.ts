/**
 * Vehicle lookup limit fixtures.
 * Run: npm run test:lookup-limits
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

for (const name of [
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "VERCEL",
]) {
  delete process.env[name];
}

const originalCwd = process.cwd();
const workDir = mkdtempSync(path.join(tmpdir(), "av-lookup-limits-"));
process.chdir(workDir);

async function main() {
  const {
    LOOKUP_GLOBAL_MAX_PER_DAY,
    LOOKUP_MAX_PER_IP,
    tryConsumeVehicleLookup,
  } = await import("./lookup-limits");

  const ip = "203.0.113.7";
  for (let i = 0; i < LOOKUP_MAX_PER_IP; i++) {
    assert.equal(await tryConsumeVehicleLookup(ip), true, `check ${i + 1}`);
  }
  assert.equal(
    await tryConsumeVehicleLookup(ip),
    false,
    "IP limit blocks the next fresh check",
  );
  assert.equal(
    await tryConsumeVehicleLookup("192.0.2.8"),
    true,
    "another IP can still check",
  );

  const used = LOOKUP_MAX_PER_IP + 1;
  for (let i = used; i < LOOKUP_GLOBAL_MAX_PER_DAY; i++) {
    assert.equal(
      await tryConsumeVehicleLookup(`198.51.100.${i}`),
      true,
      `global fill ${i}`,
    );
  }
  assert.equal(
    await tryConsumeVehicleLookup("192.0.2.9"),
    false,
    "global daily cap blocks a fresh IP",
  );

  process.env.VERCEL = "1";
  assert.equal(
    await tryConsumeVehicleLookup("192.0.2.15"),
    false,
    "missing Redis on Vercel fails closed",
  );
  delete process.env.VERCEL;

  console.log("Vehicle lookup limit tests passed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    process.chdir(originalCwd);
    rmSync(workDir, { recursive: true, force: true });
  });
