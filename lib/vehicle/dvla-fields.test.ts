/**
 * DVLA field mapping regression tests.
 * Run: npx tsx lib/vehicle/dvla-fields.test.ts
 */
import assert from "node:assert/strict";
import {
  categoryHintFromDvla,
  displayCo2Emissions,
  formatCo2Emissions,
  mapMotStatus,
  mapTaxStatus,
  resolveRegistrationMonths,
  ulezStatusLabel,
} from "@/lib/vehicle/dvla-fields";

function run(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS  ${name}`);
  } catch (error) {
    console.error(`FAIL  ${name}`);
    throw error;
  }
}

run("tax status uses explicit values, not substring taxed", () => {
  assert.equal(mapTaxStatus("Taxed").status, "Taxed");
  assert.equal(mapTaxStatus("Untaxed").status, "Untaxed");
  assert.equal(mapTaxStatus("SORN").status, "SORN");
  assert.equal(mapTaxStatus("untaxed").status, "Untaxed");
  assert.equal(mapTaxStatus("not taxed").status, "Untaxed");
  assert.equal(mapTaxStatus("something taxed somehow").status, "Unknown");
  assert.equal(mapTaxStatus("").status, "Unknown");
});

run("MOT status never maps Not valid or no-details to Valid", () => {
  assert.equal(mapMotStatus("2027-01-01", "Valid").status, "Valid");
  assert.equal(mapMotStatus("2020-01-01", "Valid").status, "Expired");
  assert.equal(mapMotStatus("2027-12-12", "Not valid").status, "Expired");
  assert.equal(mapMotStatus(null, "Not valid").status, "Expired");
  assert.equal(mapMotStatus(null, "No details held by DVLA").status, "Unknown");
  assert.equal(mapMotStatus(null, "No results returned").status, "Unknown");
  // No-details must not become Valid from the phrase; a real future expiry still can.
  assert.equal(mapMotStatus("2099-01-01", "No details held by DVLA").status, "Valid");
  assert.equal(mapMotStatus("2001-01-01", "No details held by DVLA").status, "Expired");
  assert.equal(mapMotStatus(null, "mystery wording").status, "Unknown");
});

run("MOT with only an expiry date uses the date, never invents Valid without it", () => {
  assert.equal(mapMotStatus("2099-06-01", null).status, "Valid");
  assert.equal(mapMotStatus("2001-06-01", null).status, "Expired");
  assert.equal(mapMotStatus(null, null).status, "Unknown");
});

run("zero CO2 is unknown unless the fuel is zero-emission", () => {
  assert.equal(displayCo2Emissions(0, "Petrol"), null);
  assert.equal(displayCo2Emissions(0, "Diesel"), null);
  assert.equal(displayCo2Emissions(0, "Hybrid Electric"), null);
  assert.equal(displayCo2Emissions(0, "Electric"), 0);
  assert.equal(displayCo2Emissions(0, "ELECTRICITY"), 0);
  assert.equal(displayCo2Emissions(133, "Diesel"), 133);
  assert.equal(formatCo2Emissions(0, "Petrol"), null);
  assert.equal(formatCo2Emissions(0, "Electric"), "0 g/km");
});

run("imported vehicles keep original registration separate from UK registration", () => {
  const classic = resolveRegistrationMonths({
    dvlaMonthOfFirstRegistration: "2022-02",
    manufactureDate: "1967-12-31",
    dvsaRegistrationDate: "1967-12-31",
    yearOfManufacture: 1967,
  });
  assert.equal(classic.monthOfFirstRegistration, "1967-12");
  assert.equal(classic.ukRegistrationMonth, "2022-02");

  const ukCar = resolveRegistrationMonths({
    dvlaMonthOfFirstRegistration: "2014-12",
    manufactureDate: "2014-12-18",
    dvsaRegistrationDate: "2014-12-18",
    yearOfManufacture: 2014,
  });
  assert.equal(ukCar.monthOfFirstRegistration, "2014-12");
  assert.equal(ukCar.ukRegistrationMonth, null);
});

run("DVLA type approval and wheelplan only yield safe category hints", () => {
  assert.equal(categoryHintFromDvla({ typeApproval: "L3", wheelplan: "2 WHEEL" }), "motorcycle");
  assert.equal(categoryHintFromDvla({ typeApproval: "L1", wheelplan: null }), "scooter");
  assert.equal(categoryHintFromDvla({ typeApproval: "N1", wheelplan: "2 AXLE RIGID BODY" }), "van");
  assert.equal(categoryHintFromDvla({ typeApproval: "M1", wheelplan: "2 AXLE RIGID BODY" }), null);
  assert.equal(categoryHintFromDvla({ typeApproval: "N3", wheelplan: "3 AXLE RIGID BODY" }), null);
});

run("ULEZ never claims confirmed compliance from Euro status", () => {
  assert.equal(ulezStatusLabel("EURO 6"), "Not confirmed");
  assert.equal(ulezStatusLabel("EURO VI E"), "Not confirmed");
  assert.equal(ulezStatusLabel(null), "Not confirmed");
});

console.log("All DVLA field tests passed.");
