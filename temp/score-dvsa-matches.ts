import { readFileSync } from "node:fs";
import { resolveVehicleImage } from "../lib/vehicle/images";

type Row = {
  registration: string;
  ok: boolean;
  make?: string;
  model?: string;
  fuelType?: string;
  engineSize?: string | number | null;
  registrationDate?: string;
  manufactureDate?: string;
  error?: string;
};

const rows = JSON.parse(
  readFileSync("temp/dvsa-variant-results.json", "utf8"),
) as Row[];

const ok = rows.filter((row) => row.ok);
const failed = rows.filter((row) => !row.ok);
console.log(`rows ${rows.length} ok ${ok.length} failed ${failed.length}`);
for (const row of failed) {
  console.log(`FAIL ${row.registration} ${row.error ?? ""}`);
}

for (const row of ok) {
  const year = Number(String(row.registrationDate ?? "").slice(0, 4)) || null;
  const engine = Number(row.engineSize);
  const result = resolveVehicleImage({
    registration: row.registration,
    make: row.make,
    model: row.model,
    fuelType: row.fuelType,
    engineCapacity: Number.isFinite(engine) ? engine : null,
    year,
    firstRegistrationDate: row.registrationDate,
  });
  const file = result.record?.filename ?? "PLACEHOLDER";
  console.log(
    `${row.registration} | ${row.make} | ${row.model} | ${row.fuelType} | ${row.engineSize ?? "-"} | ${row.registrationDate} | ${file}`,
  );
}
