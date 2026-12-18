/**
 * Live DVLA vs DVSA field audit. Prints report fields only, never credentials.
 * Usage: node --conditions=react-server --env-file-if-exists=.env.local --import tsx temp/dvla-live-audit.mjs
 */
import { fetchDvlaVehicle, mapDvlaToDetails } from "../lib/api/dvla.ts";
import { fetchDvsaVehicleByRegistration } from "../lib/api/dvsa.ts";
import { lookupVehicle } from "../lib/api/vehicle-service.ts";
import { resolveVehicleImage } from "../lib/vehicle/images.ts";

process.env.USE_MOCK_DATA = "false";

const CASES = [
  { reg: "OV64RYA", label: "modern car (VW CC)" },
  { reg: "RWF342E", label: "classic (1967 Crown)" },
  { reg: "BA69UCC", label: "imported (2020 Crown S220)" },
  { reg: "YM67HHV", label: "van (Ford Transit)" },
  { reg: "WU18VLY", label: "motorcycle (Yamaha MT-125)" },
  { reg: "PN06YSE", label: "previously DVSA-miss / no MOT" },
  { reg: "EF70SNK", label: "electric (VW ID.3)" },
  { reg: "EY76NXH", label: "truck (production DAF candidate)" },
  { reg: "AY70RYH", label: "commercial (production Econic candidate)" },
  { reg: "XGZ6333", label: "modern BMW (production 220i candidate)" },
];

function pick(obj, keys) {
  const out = {};
  for (const k of keys) out[k] = obj?.[k] ?? null;
  return out;
}

function cmp(a, b) {
  const na = a == null || a === "" ? null : String(a).trim().toLowerCase();
  const nb = b == null || b === "" ? null : String(b).trim().toLowerCase();
  if (na == null && nb == null) return "both-null";
  if (na == null) return "dvla-only";
  if (nb == null) return "dvsa-only";
  if (na === nb) return "match";
  // numeric soft match
  const numa = Number(na);
  const numb = Number(nb);
  if (Number.isFinite(numa) && Number.isFinite(numb) && numa === numb) return "match";
  return "differ";
}

async function auditOne(reg, label) {
  const started = Date.now();
  let dvla = null;
  let dvlaErr = null;
  let dvsa = null;
  let dvsaErr = null;

  try {
    dvla = await fetchDvlaVehicle(reg);
  } catch (e) {
    dvlaErr = { name: e?.name, code: e?.code, status: e?.status, message: e?.message };
  }

  try {
    dvsa = await fetchDvsaVehicleByRegistration(reg);
  } catch (e) {
    dvsaErr = { name: e?.name, code: e?.code, status: e?.status, message: e?.message };
  }

  const merged = await lookupVehicle(reg);
  const ms = Date.now() - started;

  const mapped = dvla ? mapDvlaToDetails(dvla) : null;
  const fieldPairs = [
    ["make", dvla?.make, dvsa?.make],
    ["model", "(empty from DVLA)", dvsa?.model],
    ["colour", dvla?.colour, dvsa?.primaryColour],
    ["fuelType", dvla?.fuelType, dvsa?.fuelType],
    ["engine", dvla?.engineCapacity, dvsa?.engineSize],
    ["year", dvla?.yearOfManufacture, dvsa?.manufactureDate],
    ["firstReg", dvla?.monthOfFirstRegistration, dvsa?.registrationDate || dvsa?.firstUsedDate],
  ];

  const comparisons = Object.fromEntries(
    fieldPairs.map(([name, a, b]) => [name, { dvla: a ?? null, dvsa: b ?? null, result: cmp(a, b) }]),
  );

  let imageProbe = null;
  if (merged.ok) {
    const s = merged.data.summary;
    const d = merged.data.details;
    imageProbe = {
      chosen: s.imageSrc,
      confidence: s.imageMatchConfidence,
      reason: s.imageMatchReason,
      fallback: s.imageFallbackUsed,
      ambiguous: s.imageMatchAmbiguous,
      withWheelplan: resolveVehicleImage({
        make: s.make,
        model: s.model,
        year: s.year,
        firstRegistrationDate: d.monthOfFirstRegistration,
        fuelType: s.fuelType,
        engineCapacity: s.engineCapacity,
        wheelplan: d.wheelplan,
        bodyType: s.modelVariant,
      }).filename,
      withoutWheelplan: resolveVehicleImage({
        make: s.make,
        model: s.model,
        year: s.year,
        firstRegistrationDate: d.monthOfFirstRegistration,
        fuelType: s.fuelType,
        engineCapacity: s.engineCapacity,
        bodyType: s.modelVariant,
      }).filename,
    };
  }

  return {
    reg,
    label,
    ms,
    dvlaOk: Boolean(dvla),
    dvsaOk: Boolean(dvsa),
    dvlaErr,
    dvsaErr,
    dvlaRaw: dvla
      ? pick(dvla, [
          "registrationNumber",
          "taxStatus",
          "taxDueDate",
          "motStatus",
          "motExpiryDate",
          "make",
          "yearOfManufacture",
          "engineCapacity",
          "co2Emissions",
          "fuelType",
          "markedForExport",
          "colour",
          "typeApproval",
          "wheelplan",
          "revenueWeight",
          "dateOfLastV5CIssued",
          "euroStatus",
          "realDrivingEmissions",
          "monthOfFirstRegistration",
        ])
      : null,
    dvsaRaw: dvsa
      ? {
          make: dvsa.make ?? null,
          model: dvsa.model ?? null,
          primaryColour: dvsa.primaryColour ?? null,
          fuelType: dvsa.fuelType ?? null,
          engineSize: dvsa.engineSize ?? null,
          manufactureDate: dvsa.manufactureDate ?? null,
          registrationDate: dvsa.registrationDate ?? null,
          firstUsedDate: dvsa.firstUsedDate ?? null,
          motTestDueDate: dvsa.motTestDueDate ?? null,
          hasOutstandingRecall: dvsa.hasOutstandingRecall ?? null,
          motTestCount: dvsa.motTests?.length ?? 0,
        }
      : null,
    comparisons,
    mappedTax: mapped?.tax ?? null,
    mappedMotExpiry: mapped?.motExpiryDate ?? null,
    mappedMotStatusRaw: mapped?.motStatusRaw ?? null,
    merged: merged.ok
      ? {
          sources: merged.data.dataQuality.sources,
          vehicle: `${merged.data.summary.year ?? "?"} ${merged.data.summary.make} ${merged.data.summary.model}`,
          colour: merged.data.summary.colour,
          fuel: merged.data.summary.fuelType,
          engineCc: merged.data.summary.engineCapacity,
          firstRegistered: merged.data.details.monthOfFirstRegistration,
          tax: merged.data.summary.tax,
          mot: merged.data.summary.motStatus,
          co2: merged.data.details.co2Emissions,
          euro: merged.data.details.euroStatus,
          v5c: merged.data.details.dateOfLastV5CIssued,
          wheelplan: merged.data.details.wheelplan,
          typeApproval: merged.data.details.typeApproval,
          revenueWeight: merged.data.details.revenueWeight,
          markedForExport: merged.data.details.markedForExport,
          rde: merged.data.details.realDrivingEmissions,
          motTests: merged.data.motTests.length,
          latestMileage: merged.data.summary.latestMileage,
          image: merged.data.summary.imageSrc,
          imageReason: merged.data.summary.imageMatchReason,
          cardWouldShow: {
            tax: merged.data.summary.tax.status,
            mot: merged.data.summary.motStatus.status,
            co2: merged.data.details.co2Emissions,
            euro: merged.data.details.euroStatus,
            colour: merged.data.summary.colour,
            registered: merged.data.details.monthOfFirstRegistration,
          },
        }
      : { error: merged.error },
    imageProbe,
  };
}

async function main() {
  // Sanity: never print env secrets
  const keyPresent = Boolean(process.env.DVLA_API_KEY);
  const keyLooksLikePlaceholder = !process.env.DVLA_API_KEY || process.env.DVLA_API_KEY.length < 10;
  console.log(
    JSON.stringify(
      {
        audit: "dvla-live-integration",
        dvlaKeyConfigured: keyPresent && !keyLooksLikePlaceholder,
        dvlaUrlHost: (() => {
          try {
            return new URL(process.env.DVLA_API_URL || "https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles").host;
          } catch {
            return "invalid-url";
          }
        })(),
        caseCount: CASES.length,
      },
      null,
      2,
    ),
  );

  const results = [];
  for (const c of CASES) {
    console.error(`Auditing ${c.reg} (${c.label})...`);
    try {
      const row = await auditOne(c.reg, c.label);
      results.push(row);
      console.log(JSON.stringify(row, null, 2));
    } catch (e) {
      const fail = {
        reg: c.reg,
        label: c.label,
        fatal: e instanceof Error ? `${e.name}: ${e.message}` : String(e),
      };
      results.push(fail);
      console.log(JSON.stringify(fail, null, 2));
    }
  }

  const summary = {
    total: results.length,
    dvlaOk: results.filter((r) => r.dvlaOk).length,
    dvsaOk: results.filter((r) => r.dvsaOk).length,
    mergedOk: results.filter((r) => r.merged && !r.merged.error).length,
    sourcesDvlaDvsa: results.filter(
      (r) =>
        Array.isArray(r.merged?.sources) &&
        r.merged.sources.includes("DVLA") &&
        r.merged.sources.includes("DVSA"),
    ).length,
    taxKnown: results.filter((r) => r.merged?.tax && r.merged.tax.status !== "Unknown").length,
    co2Present: results.filter((r) => r.merged?.co2 != null).length,
    euroPresent: results.filter((r) => r.merged?.euro).length,
    v5cPresent: results.filter((r) => r.merged?.v5c).length,
    wheelplanChangedImage: results.filter(
      (r) =>
        r.imageProbe &&
        r.imageProbe.withWheelplan !== r.imageProbe.withoutWheelplan,
    ).length,
  };
  console.log("\nSUMMARY");
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err instanceof Error ? `${err.name}: ${err.message}` : err);
  process.exit(1);
});
