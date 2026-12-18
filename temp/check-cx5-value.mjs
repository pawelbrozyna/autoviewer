process.env.USE_MOCK_DATA = "false";
import { lookupVehicle } from "../lib/api/vehicle-service.ts";
import {
  indicativeVehicleValue,
  formatIndicativeGbp,
} from "../lib/valuation/indicative-value.ts";

const r = await lookupVehicle("BJ71KRV");
if (!r.ok) {
  console.log(r.error);
  process.exit(1);
}
const s = r.data.summary;
const input = {
  make: s.make,
  model: s.model,
  year: s.year,
  mileage: s.latestMileage,
  fuelType: s.fuelType,
  vehicleCategory: s.vehicleCategory,
};
const v = indicativeVehicleValue(input);
const noMileage = indicativeVehicleValue({ ...input, mileage: null });
console.log(
  JSON.stringify(
    {
      vehicle: `${s.year} ${s.make} ${s.model}`,
      fuel: s.fuelType,
      colour: s.colour,
      mileage: s.latestMileage,
      motTests: r.data.motTests.length,
      value: v,
      formatted: v ? formatIndicativeGbp(v.amountGbp) : null,
      withoutMileage: noMileage,
      withoutMileageFormatted: noMileage
        ? formatIndicativeGbp(noMileage.amountGbp)
        : null,
      note: "guide: CX-5 class anchor 42000, age 5 retention 0.49 => ~20580 before mileage",
    },
    null,
    2,
  ),
);
