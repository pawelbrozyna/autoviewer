/**
 * Class-table indicative values.
 * Run: npx tsx lib/valuation/indicative-value.test.ts
 */
import assert from "node:assert/strict";
import {
  INDICATIVE_VALUE_TOLERANCE,
  indicativeVehicleValue,
} from "@/lib/valuation/indicative-value";

const nowYear = 2026;

function run(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS  ${name}`);
  } catch (error) {
    console.error(`FAIL  ${name}`);
    throw error;
  }
}

function price(input: Parameters<typeof indicativeVehicleValue>[0]) {
  return indicativeVehicleValue(input, { nowYear })?.amountGbp ?? null;
}

run("ordinary cars get one midpoint and a fixed tolerance", () => {
  const value = indicativeVehicleValue(
    { make: "Suzuki", model: "Swift 1.2 Dualjet SZ5", year: 2019, mileage: 48320, fuelType: "Petrol" },
    { nowYear },
  );
  assert.ok(value);
  assert.equal(value.tolerance, INDICATIVE_VALUE_TOLERANCE);
  assert.ok(value.amountGbp >= 6000 && value.amountGbp <= 11000);
});

run("a newer premium SUV prices above an older supermini", () => {
  const swift = price({ make: "Suzuki", model: "Swift", year: 2019, mileage: 48320 });
  const glc = price({ make: "Mercedes-Benz", model: "GLC 220 d AMG Line", year: 2022, mileage: 42150 });
  assert.ok(swift && glc && glc > swift * 2);
});

run("a taxi is cheaper than the same private car", () => {
  const privateCar = price({ make: "Toyota", model: "Prius", year: 2016, mileage: 160000 });
  const taxi = price({ make: "Toyota", model: "Prius private hire", year: 2016, mileage: 160000 });
  assert.ok(privateCar && taxi && taxi < privateCar);
});

run("a purpose-built cab still gets a vehicle price", () => {
  const cab = price({ make: "LTI", model: "TX4", year: 2016, mileage: 180000 });
  assert.ok(cab && cab >= 4000 && cab <= 14000);
});

run("popular old enthusiast cars stay above a banger floor", () => {
  const mx5 = price({ make: "Mazda", model: "MX-5", year: 1994, mileage: 90000 });
  const defender = price({ make: "Land Rover", model: "Defender 90", year: 2008, mileage: 110000 });
  assert.ok(mx5 && mx5 >= 6000);
  assert.ok(defender && defender >= 12000);
});

run("buses, fleets and rare exotics have no number", () => {
  assert.equal(price({ make: "Alexander Dennis", model: "Enviro400", year: 2018, mileage: 200000 }), null);
  assert.equal(price({ make: "Mercedes-Benz", model: "Sprinter", year: 2019, mileage: 40000, vehicleCategory: "public_service" }), null);
  assert.equal(price({ make: "Porsche", model: "911 Carrera", year: 2018, mileage: 20000 }), null);
  assert.equal(price({ make: "Ford", model: "Fiesta", year: null, mileage: 40000 }), null);
});

run("an unknown ordinary model still gets a guide", () => {
  const value = price({ make: "Kia", model: "Proceed GT", year: 2020, mileage: 35000 });
  assert.ok(value && value >= 8000);
});
