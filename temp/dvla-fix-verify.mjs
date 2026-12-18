/**
 * Live verification of DVLA audit fixes. Never prints credentials.
 */
import { lookupVehicle } from "../lib/api/vehicle-service.ts";
import { fetchDvlaVehicle } from "../lib/api/dvla.ts";

process.env.USE_MOCK_DATA = "false";

const CASES = [
  { reg: "OV64RYA", expect: { tax: "Taxed", hasImage: true } },
  { reg: "RWF342E", expect: { tax: "Untaxed", originalRegYear: "1967", ukRegYear: "2022", co2Null: true } },
  { reg: "BA69UCC", expect: { tax: "Taxed", imageIncludes: "s220", co2Null: true } },
  { reg: "WU18VLY", expect: { tax: "Untaxed", mot: "Expired", co2Null: true } },
  { reg: "EF70SNK", expect: { tax: "Taxed", imageIncludes: "id-3", co2Zero: true } },
  { reg: "YM67HHV", expect: { tax: "Taxed", imageIncludes: "transit" } },
  { reg: "EY76NXH", expect: { tax: "Taxed", mot: "Unknown" } },
  { reg: "AY70RYH", expect: { tax: "Taxed" } },
];

function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` - ${detail}` : ""}`);
  return ok;
}

async function main() {
  console.log(
    JSON.stringify({
      dvlaConfigured: Boolean(process.env.DVLA_API_KEY),
      host: new URL(
        process.env.DVLA_API_URL ||
          "https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles",
      ).host,
    }),
  );

  let failures = 0;
  for (const { reg, expect } of CASES) {
    const raw = await fetchDvlaVehicle(reg).catch((e) => ({ error: e.code || e.message }));
    const merged = await lookupVehicle(reg);
    if (!merged.ok) {
      failures += 1;
      check(reg, false, `lookup ${merged.error.code}`);
      continue;
    }
    const s = merged.data.summary;
    const d = merged.data.details;
    const parts = [];
    if (expect.tax && !check(`${reg} tax`, s.tax.status === expect.tax, `${s.tax.status}`))
      failures += 1;
    if (expect.mot && !check(`${reg} mot`, s.motStatus.status === expect.mot, `${s.motStatus.status}`))
      failures += 1;
    if (expect.originalRegYear) {
      const ok = (d.monthOfFirstRegistration || "").startsWith(expect.originalRegYear);
      if (!check(`${reg} original reg`, ok, d.monthOfFirstRegistration)) failures += 1;
    }
    if (expect.ukRegYear) {
      const ok = (d.ukRegistrationMonth || "").startsWith(expect.ukRegYear);
      if (!check(`${reg} uk reg`, ok, d.ukRegistrationMonth)) failures += 1;
    }
    if (expect.co2Null && !check(`${reg} co2 null`, d.co2Emissions == null, String(d.co2Emissions)))
      failures += 1;
    if (expect.co2Zero && !check(`${reg} co2 zero`, d.co2Emissions === 0, String(d.co2Emissions)))
      failures += 1;
    if (expect.hasImage && !check(`${reg} image`, Boolean(s.imageSrc), s.imageMatchReason))
      failures += 1;
    if (
      expect.imageIncludes &&
      !check(
        `${reg} image`,
        Boolean(s.imageSrc && s.imageSrc.includes(expect.imageIncludes)),
        s.imageSrc || s.imageMatchReason,
      )
    )
      failures += 1;

    parts.push(
      `sources=${merged.data.dataQuality.sources.join("+")}`,
      `tax=${s.tax.status}`,
      `mot=${s.motStatus.status}`,
      `co2=${d.co2Emissions}`,
      `first=${d.monthOfFirstRegistration}`,
      `uk=${d.ukRegistrationMonth}`,
      `v5c=${d.dateOfLastV5CIssued}`,
      `export=${d.markedForExport}`,
      `euro=${d.euroStatus}`,
      `rev=${d.revenueWeight}`,
      `image=${s.imageSrc || "none"}`,
      `dvlaTax=${raw.taxStatus || raw.error}`,
      `dvlaMot=${raw.motStatus || ""}`,
    );
    console.log(`INFO  ${reg}: ${parts.join(" | ")}`);
  }

  console.log(failures === 0 ? "\nAll live DVLA fix checks passed." : `\n${failures} live check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err instanceof Error ? `${err.name}: ${err.message}` : err);
  process.exit(1);
});
