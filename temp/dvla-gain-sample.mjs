/**
 * Brief DVLA+DVSA data-gain sample. No credentials logged.
 */
import { fetchDvlaVehicle } from "../lib/api/dvla.ts";
import { fetchDvsaVehicleByRegistration } from "../lib/api/dvsa.ts";
import { lookupVehicle } from "../lib/api/vehicle-service.ts";

process.env.USE_MOCK_DATA = "false";

const REGS = ["OV64RYA", "BA69UCC", "EF70SNK", "YM67HHV", "WU18VLY"];

function present(v) {
  return v !== null && v !== undefined && v !== "" && v !== "Unknown" && v !== "Vehicle";
}

async function main() {
  for (const reg of REGS) {
    const [dvla, dvsa, merged] = await Promise.all([
      fetchDvlaVehicle(reg).catch((e) => ({ error: e.code || e.message })),
      fetchDvsaVehicleByRegistration(reg).catch((e) => ({ error: e.code || e.message })),
      lookupVehicle(reg),
    ]);
    if (!merged.ok) {
      console.log(`\n${reg}: LOOKUP FAIL ${merged.error.code}`);
      continue;
    }
    const s = merged.data.summary;
    const d = merged.data.details;
    const dvlaOnly = [];
    if (present(d.co2Emissions) || d.co2Emissions === 0) dvlaOnly.push(`CO2=${d.co2Emissions}`);
    if (present(d.euroStatus)) dvlaOnly.push(`Euro=${d.euroStatus}`);
    if (present(d.dateOfLastV5CIssued)) dvlaOnly.push(`V5C=${d.dateOfLastV5CIssued}`);
    if (d.markedForExport != null) dvlaOnly.push(`export=${d.markedForExport}`);
    if (present(d.wheelplan)) dvlaOnly.push(`wheelplan=${d.wheelplan}`);
    if (present(d.typeApproval)) dvlaOnly.push(`typeApproval=${d.typeApproval}`);
    if (present(d.revenueWeight)) dvlaOnly.push(`revenueKg=${d.revenueWeight}`);
    if (present(d.realDrivingEmissions)) dvlaOnly.push(`RDE=${d.realDrivingEmissions}`);
    if (present(s.tax.status)) dvlaOnly.push(`tax=${s.tax.status}`);
    if (present(s.tax.dueDate)) dvlaOnly.push(`taxDue=${s.tax.dueDate}`);
    if (present(d.ukRegistrationMonth)) dvlaOnly.push(`ukReg=${d.ukRegistrationMonth}`);

    const invented = [];
    // Fields that must come from APIs / catalogue, never invented placeholders pretending to be facts
    if (s.powerBhp != null) invented.push("powerBhp");
    if (s.combinedMpg != null) invented.push("combinedMpg");
    if (s.annualRoadTaxGbp != null) invented.push("annualRoadTaxGbp");
    if (s.transmission) invented.push(`transmission=${s.transmission}`);
    // ULEZ must not claim compliance
    // Check free-report style: we don't store ulez on record; reports hardcode Not confirmed

    console.log(`\n${reg}: ${s.year} ${s.make} ${s.model}`);
    console.log(`  sources: ${merged.data.dataQuality.sources.join("+")}`);
    console.log(
      `  DVSA core: model=${dvsa.model || "-"} colour=${dvsa.primaryColour || "-"} fuel=${dvsa.fuelType || "-"} engine=${dvsa.engineSize ?? "-"} motTests=${dvsa.motTests?.length ?? 0}`,
    );
    console.log(
      `  DVLA extra: ${dvlaOnly.length ? dvlaOnly.join("; ") : "(none beyond overlap)"}`,
    );
    console.log(
      `  report: tax=${s.tax.status} mot=${s.motStatus.status} mileage=${s.latestMileage ?? "n/a"} image=${s.imageSrc ? "catalogue" : "placeholder"} ulezPolicy=Not confirmed`,
    );
    console.log(
      `  inventedFields: ${invented.length ? invented.join(", ") : "none"}`,
    );
    console.log(
      `  rawDvlaTax=${dvla.taxStatus || dvla.error} rawDvlaMot=${dvla.motStatus || "-"}`,
    );
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
