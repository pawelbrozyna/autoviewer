/**
 * Read-only DVSA identity probe. Does not change the catalogue.
 * Usage: node --conditions=react-server --env-file-if-exists=.env.local --import tsx temp/dvsa-variant-probe.ts reg1 reg2
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { DvsaApiError, fetchMotHistory } from "@/lib/server/dvsa-client";

const outPath = "temp/dvsa-variant-results.json";
const regs = process.argv.slice(2).map((reg) => reg.trim()).filter(Boolean);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type Row = {
  query: string;
  ok: boolean;
  status?: number;
  code?: string;
  registration?: string;
  make?: string;
  model?: string;
  fuelType?: string;
  engineSize?: string | number;
  primaryColour?: string;
  firstUsedDate?: string;
  registrationDate?: string;
  manufactureDate?: string;
  error?: string;
};

async function main() {
  const existing: Row[] = existsSync(outPath)
    ? (JSON.parse(readFileSync(outPath, "utf8")) as Row[])
    : [];
  const seen = new Set(existing.filter((row) => row.ok).map((row) => row.query));

  for (const reg of regs) {
    const key = reg.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (seen.has(key)) {
      console.log(`SKIP ${key}`);
      continue;
    }
    try {
      const vehicle = await fetchMotHistory(reg);
      const row: Row = {
        query: key,
        ok: true,
        registration: vehicle.registration,
        make: vehicle.make,
        model: vehicle.model,
        fuelType: vehicle.fuelType,
        engineSize: vehicle.engineSize,
        primaryColour: vehicle.primaryColour,
        firstUsedDate: vehicle.firstUsedDate,
        registrationDate: vehicle.registrationDate,
        manufactureDate: vehicle.manufactureDate,
      };
      existing.push(row);
      console.log(
        `OK ${key} | ${vehicle.make ?? "-"} | ${vehicle.model ?? "-"} | ${vehicle.fuelType ?? "-"} | ${vehicle.engineSize ?? "-"} | ${vehicle.registrationDate ?? vehicle.firstUsedDate ?? "-"} | ${vehicle.manufactureDate ?? "-"}`,
      );
    } catch (error) {
      const row: Row = {
        query: key,
        ok: false,
        error: error instanceof Error ? error.message : "unknown",
      };
      if (error instanceof DvsaApiError) {
        row.status = error.status;
        row.code = error.code;
        if (error.code === "RATE_LIMITED") {
          existing.push(row);
          writeFileSync(outPath, JSON.stringify(existing, null, 2));
          console.error(`RATE LIMITED on ${key}: ${error.message}`);
          process.exit(2);
        }
      }
      existing.push(row);
      console.log(`FAIL ${key} | ${row.code ?? "-"} | ${row.error}`);
    }
    writeFileSync(outPath, JSON.stringify(existing, null, 2));
    await sleep(400);
  }
}

main();
