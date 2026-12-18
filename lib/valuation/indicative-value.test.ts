/**
 * Class-table indicative values.
 * Run: npx tsx lib/valuation/indicative-value.test.ts
 */
import assert from "node:assert/strict";
import { indicativeVehicleValue } from "@/lib/valuation/indicative-value";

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

run("ordinary cars get one midpoint", () => {
  const value = indicativeVehicleValue(
    { make: "Suzuki", model: "Swift 1.2 Dualjet SZ5", year: 2019, mileage: 48320, fuelType: "Petrol" },
    { nowYear },
  );
  assert.deepEqual(value, { amountGbp: 6400 });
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

run("an identified model without its own class row still gets the ordinary guide", () => {
  assert.equal(price({ make: "Kia", model: "Proceed GT", year: 2020, mileage: 35000 }), 8900);
});

run("passenger cars keep the current guide", () => {
  assert.equal(price({ make: "Ford", model: "Fiesta", year: 2018, mileage: 40000 }), 6000);
  assert.equal(price({ make: "BMW", model: "320d", year: 2018, mileage: 60000 }), 12700);
  assert.equal(price({ make: "Volvo", model: "XC60", year: 2019, mileage: 50000 }), 17800);
  assert.equal(
    price({ make: "Mercedes-Benz", model: "GLC 220 d AMG Line", year: 2022, mileage: 42150 }),
    23900,
  );
});

run("2021 CX-5 sits near late-2026 UK used medians", () => {
  assert.equal(
    price({ make: "Mazda", model: "CX-5 Sport", year: 2021, mileage: 24566, fuelType: "Petrol" }),
    15500,
  );
});

run("supported vans keep the current guide", () => {
  assert.equal(
    price({ make: "Ford", model: "Transit Custom 300", year: 2019, mileage: 60000, fuelType: "Diesel" }),
    9800,
  );
  assert.equal(price({ make: "Mercedes-Benz", model: "Sprinter", year: 2019, mileage: 40000 }), 10600);
  assert.equal(price({ make: "Renault", model: "Trafic", year: 2018, mileage: 70000 }), 8600);
});

run("trucks, buses, specialist and agricultural vehicles are not priced", () => {
  assert.equal(
    price({ make: "DAF Trucks", model: "UNKNOWN", year: 2026, mileage: null, fuelType: "Diesel" }),
    null,
  );
  assert.equal(price({ make: "DAF", model: "XF 480", year: 2020, mileage: 400000 }), null);
  assert.equal(
    price({ make: "Mercedes", model: "Econic", year: 2020, mileage: 623696, fuelType: "Diesel" }),
    null,
  );
  assert.equal(
    price({ make: "Mercedes-Benz", model: "Econic Econic", year: 2020, mileage: 623696 }),
    null,
  );
  assert.equal(price({ make: "Scania", model: "R450", year: 2019, mileage: 500000 }), null);
  assert.equal(price({ make: "Alexander Dennis", model: "Enviro400", year: 2018, mileage: 200000 }), null);
  assert.equal(price({ make: "John Deere", model: "6130R", year: 2018, mileage: 4000 }), null);
  assert.equal(price({ make: "JCB", model: "3CX", year: 2017, mileage: 3000 }), null);
  assert.equal(
    price({ make: "Ford", model: "Fiesta", year: 2018, mileage: 40000, vehicleCategory: "specialist" }),
    null,
  );
});

run("unknown models are not priced", () => {
  assert.equal(price({ make: "Ford", model: "UNKNOWN", year: 2018, mileage: 40000 }), null);
  assert.equal(price({ make: "BMW", model: "UNKNOWN UNKNOWN", year: 2022 }), null);
  assert.equal(price({ make: "Kia", model: "", year: 2020, mileage: 35000 }), null);
  assert.equal(price({ make: "Kia", model: null, year: 2020, mileage: 35000 }), null);
  assert.equal(price({ make: "", model: "Fiesta", year: 2018, mileage: 40000 }), null);
});
