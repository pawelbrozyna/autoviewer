/**
 * One-off synthetic Full Vehicle Report PDF stress test (TEST123).
 * Uses production generateFullReportPdf path. No paid external APIs.
 * Output: temp/autoviewer-paid-report-stress-test.pdf
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { generateFullReportPdf } from "@/lib/reports/full-pdf";
import type { PremiumMockData } from "@/lib/reports/stress/fixtures";
import {
  formatRegistrationDisplay,
  normalizeRegistration,
} from "@/lib/vehicle/registration";
import { modelTitleFields } from "@/lib/vehicle/model-title";
import type {
  BuyerScoreResult,
  MileagePoint,
  MotDefect,
  MotTest,
  RecallStatus,
  VehicleRecord,
} from "@/types/vehicle";

const OUTPUT_FILE = path.join(
  process.cwd(),
  "temp",
  "autoviewer-paid-report-stress-test.pdf",
);
const ICON_DIR = path.join(process.cwd(), "public", "report-icons");
const FONT_PATH = path.join(
  process.cwd(),
  "public",
  "fonts",
  "BarlowCondensed-SemiBold.ttf",
);
/** Closest available catalogue image for a late-2010s BMW saloon coupe era. */
const IMAGE_SRC = "/cars/bmw-4-series-f32-facelift-2017-2020.webp";

const ICON_NAMES = [
  "check",
  "warning",
  "lock",
  "lock-white",
  "calendar",
  "mileage",
  "engine",
  "co2",
  "leaf",
  "fuel",
  "car",
  "shield-check",
  "clipboard",
  "document",
  "user",
  "wrench",
  "pound",
  "history",
  "info",
] as const;

function mot(
  date: string,
  result: MotTest["testResult"],
  mileage: number,
  defects: MotDefect[] = [],
  number = `9${date.replace(/-/g, "").slice(2)}001`,
): MotTest {
  return {
    completedDate: date,
    expiryDate: `${Number(date.slice(0, 4)) + 1}${date.slice(4)}`,
    testResult: result,
    odometerValue: mileage,
    odometerUnit: "mi",
    motTestNumber: number,
    defects,
  };
}

function buildMotHistory(): MotTest[] {
  return [
    mot("2026-10-02", "PASS", 128742, [
      { type: "ADVISORY", text: "Nearside front tyre worn close to legal limit" },
      { type: "ADVISORY", text: "Offside rear brake disc worn, pitted or scored" },
      { type: "ADVISORY", text: "Slight oil leak, but not excessive" },
      {
        type: "ADVISORY",
        text: "Rear suspension component corroded but not seriously weakened",
      },
    ]),
    mot("2026-03-14", "PASS", 117450, [
      { type: "ADVISORY", text: "Front brake pads wearing thin" },
      { type: "ADVISORY", text: "Undertrays fitted restricting inspection" },
    ]),
    mot("2025-09-18", "PASS", 101880, [
      {
        type: "ADVISORY",
        text: "Offside front tyre slightly damaged / cracking on outer wall",
      },
      { type: "ADVISORY", text: "Headlamp aim slightly out of alignment" },
    ]),
    mot("2025-09-11", "FAIL", 101820, [
      {
        type: "DANGEROUS",
        text: "Nearside front brake disc excessively worn and cracked",
        dangerous: true,
      },
      {
        type: "MAJOR",
        text: "Offside front brake imbalance across axle exceeds prescribed limits",
      },
      {
        type: "MAJOR",
        text: "Nearside rear coil spring fractured or broken",
      },
      {
        type: "MAJOR",
        text: "Emissions levels exceed default limits (diesel particulate)",
      },
      {
        type: "ADVISORY",
        text: "Registration plate deteriorated but not likely to be misread",
      },
    ]),
    mot("2024-12-09", "PASS", 83100, [
      { type: "ADVISORY", text: "Offside rear tyre worn close to legal limit" },
      {
        type: "ADVISORY",
        text: "Nearside front suspension arm pin or bush worn but not excessive",
      },
    ]),
    mot("2024-06-20", "PASS", 72300, [
      {
        type: "ADVISORY",
        text: "Mileage figure appears inconsistent with previous recorded readings",
      },
      { type: "ADVISORY", text: "Front brake discs worn but not seriously weakened" },
    ]),
    mot("2024-01-16", "PASS", 108750, [
      { type: "ADVISORY", text: "Oil leak from engine area, not excessive" },
      {
        type: "ADVISORY",
        text: "Rear subframe mounting corroded but not seriously weakened",
      },
    ]),
    mot("2023-09-22", "PASS", 94210, [
      { type: "ADVISORY", text: "Nearside rear tyre has cut / damage not deep enough to reach cord" },
      { type: "ADVISORY", text: "Brake pipe corroded, covered in grease or other material" },
    ]),
    mot("2023-09-15", "FAIL", 94180, [
      {
        type: "MAJOR",
        text: "Offside front tyre tread depth below requirements of 1.6mm",
      },
      {
        type: "MAJOR",
        text: "Nearside headlamp aim projected beam image too far to the right",
      },
      {
        type: "ADVISORY",
        text: "Registration plate insecure but not likely to become detached",
      },
    ]),
    mot("2022-08-30", "PASS", 78450, [
      { type: "ADVISORY", text: "Front brake pads wearing thin" },
      {
        type: "ADVISORY",
        text: "Offside rear suspension spring mounting corroded",
      },
    ]),
    mot("2021-07-12", "PASS", 62990, [
      { type: "ADVISORY", text: "Slight play in steering rack inner joint" },
      { type: "ADVISORY", text: "Exhaust has a minor leak" },
    ]),
    mot("2021-07-05", "FAIL", 62940, [
      {
        type: "DANGEROUS",
        text: "Offside front tyre has ply or cords exposed",
        dangerous: true,
      },
      {
        type: "MAJOR",
        text: "Nearside rear brake pad(s) less than 1.5mm thick",
      },
      {
        type: "MAJOR",
        text: "Service brake efficiency below requirements (imbalance)",
      },
      {
        type: "ADVISORY",
        text: "Oil leak from gearbox area",
      },
    ]),
    mot("2020-06-18", "PASS", 44102, [
      { type: "ADVISORY", text: "Windscreen damaged but not seriously affecting driver's view" },
    ]),
    mot("2019-05-21", "PASS", 27880),
    mot("2018-09-20", "PASS", 12410, [
      { type: "ADVISORY", text: "Underbody covers fitted restricting inspection" },
    ]),
  ];
}

function buildMileageHistory(): MileagePoint[] {
  return [
    { date: "2018-09-20", mileage: 12410, source: "MOT" },
    { date: "2019-05-21", mileage: 27880, source: "MOT" },
    { date: "2020-06-18", mileage: 44102, source: "MOT" },
    { date: "2021-07-12", mileage: 62990, source: "MOT" },
    { date: "2022-08-30", mileage: 78450, source: "MOT" },
    { date: "2023-09-22", mileage: 94210, source: "MOT" },
    { date: "2024-01-16", mileage: 108750, source: "MOT" },
    { date: "2024-06-20", mileage: 72300, source: "MOT" },
    { date: "2024-12-09", mileage: 83100, source: "MOT" },
    { date: "2025-09-18", mileage: 101880, source: "MOT" },
    { date: "2026-03-14", mileage: 117450, source: "MOT" },
    { date: "2026-10-02", mileage: 128742, source: "MOT" },
  ];
}

function buildBuyerScore(): BuyerScoreResult {
  return {
    score: 12,
    band: "needs-attention",
    label: "Needs attention",
    confidence: "high",
    reasons: [
      {
        type: "outstanding-finance",
        label: "Outstanding hire purchase finance recorded",
        impact: -20,
        severity: "negative",
      },
      {
        type: "category-s-write-off",
        label: "Category S structural write-off on record",
        impact: -18,
        severity: "negative",
      },
      {
        type: "historical-theft",
        label: "Historical stolen marker (recovered)",
        impact: -10,
        severity: "warning",
      },
      {
        type: "mileage-inconsistency",
        label: "Major mileage rollback of approximately 36,450 miles",
        impact: -25,
        severity: "negative",
      },
      {
        type: "many-keepers",
        label: "High number of previous keepers (7)",
        impact: -6,
        severity: "warning",
      },
      {
        type: "mot-fail",
        label: "Repeated MOT failures with dangerous and major defects",
        impact: -14,
        severity: "negative",
      },
      {
        type: "plate-changes",
        label: "Multiple number plate changes recorded",
        impact: -4,
        severity: "warning",
      },
      {
        type: "import-export",
        label: "Import / export / re-registration history",
        impact: -5,
        severity: "warning",
      },
    ],
  };
}

function buildVehicle(): VehicleRecord {
  const registration = normalizeRegistration("TEST123");
  const motTests = buildMotHistory();
  const mileageHistory = buildMileageHistory();
  const recalls: RecallStatus = {
    dataAvailable: true,
    hasOpenRecalls: true,
    count: 3,
    items: [
      {
        title: "Takata airbag inflator inspection (driver side)",
        description:
          "Driver airbag inflator may rupture. Inspection and replacement required before continued use.",
        date: "2025-11-02",
        status: "OPEN",
      },
      {
        title: "EGR cooler internal leak risk",
        description:
          "EGR cooler may develop an internal coolant leak. Dealer inspection recommended.",
        date: "2024-04-18",
        status: "OPEN",
      },
      {
        title: "Diesel particulate filter software update",
        description: "Emissions control software update outstanding.",
        date: "2023-08-09",
        status: "OPEN",
      },
      {
        title: "Battery cable routing inspection",
        description: "Completed following campaign notice.",
        date: "2019-02-14",
        status: "COMPLETED",
      },
    ],
  };

  const titles = modelTitleFields("BMW", "320d M Sport");

  return {
    summary: {
      registration,
      displayRegistration: formatRegistrationDisplay(registration),
      make: "BMW",
      model: "320d M Sport",
      year: 2017,
      fuelType: "Diesel",
      colour: "Black",
      transmission: "Automatic",
      engineCapacity: 1995,
      powerBhp: 190,
      combinedMpg: 58.9,
      annualRoadTaxGbp: 195,
      latestMileage: 128742,
      tax: { status: "Taxed", dueDate: "2027-03-01" },
      motStatus: { status: "Valid", expiryDate: "2027-10-02" },
      recalls,
      isDemo: true,
      imageSrc: IMAGE_SRC,
      ...titles,
    },
    details: {
      registration,
      make: "BMW",
      model: "320d M Sport",
      colour: "Black",
      fuelType: "Diesel",
      engineCapacity: 1995,
      yearOfManufacture: 2017,
      monthOfFirstRegistration: "2017-09-18",
      co2Emissions: 124,
      euroStatus: "EURO 6",
      transmission: "Automatic",
      wheelplan: "2 AXLE RIGID BODY",
      typeApproval: "M1",
      revenueWeight: 2125,
      markedForExport: false,
      dateOfLastV5CIssued: "2025-03-14",
      realDrivingEmissions: "2",
    },
    motTests,
    mileageHistory,
    recalls,
    buyerScore: buildBuyerScore(),
    dataQuality: {
      sources: ["MOCK"],
      notes: [
        "TEST DATA only. Synthetic Full Report stress fixture (TEST123). Not live DVLA/DVSA/finance data.",
        "VIN shown in premium history narrative for layout stress: WBA8E91070K123456.",
        "Buyer Score forced to 12/100 for worst-case premium narrative (score panel not drawn by PDF engine).",
      ],
    },
  };
}

function buildPremium(): PremiumMockData {
  return {
    finance: {
      status: "RECORD FOUND",
      detail:
        "HIGH RISK - OUTSTANDING FINANCE. Hire purchase with Example Motor Finance Ltd. Agreement start 12 June 2024. Term 48 months. Finance type: HP. Agreement reference TEST-HP-849201. Status: Outstanding (not settled). Do not purchase until the agreement is cleared and a settlement letter is obtained. VIN WBA8E91070K123456. Buyer Score 12/100 (Needs attention): outstanding finance; Category S write-off; historical theft; mileage rollback ~36,450 miles; 7 keepers; repeated MOT failures; plate changes; import/export history. Valuation (synthetic): Retail £8,950 | Private £7,700 | Trade £6,150 | Auction £5,400 (confidence: low-medium; wide range due to adverse history).",
    },
    writeOff: {
      status: "CATEGORY S",
      detail:
        "Category S (structural) write-off recorded 17 February 2021. Insurer: Example Insurance Ltd. Damage: front structural / suspension. Vehicle later repaired and returned to road - obtain full repair invoices and structural inspection. Secondary older insurance-loss record: Category N non-structural front-end loss dated 03 November 2019 (Example Insurance Ltd), repaired and returned to road. Salvage / structural-damage markers appear in historical provenance only. Vehicle is NOT currently recorded as scrapped and remains road-active with valid MOT/tax in this synthetic fixture.",
      date: "2021-02-17",
    },
    stolen: {
      status: "RECORD FOUND",
      detail:
        "HISTORICAL STOLEN MARKER ONLY - NOT currently stolen. Stolen date: 4 August 2020. Recovered: 19 August 2020. Police force: Metropolitan Police. Current stolen status: CLEAR / not recorded as stolen. Treat as adverse history, not an active theft alert.",
    },
    keepers: {
      count: 7,
      timeline: [
        { year: "2017", label: "18 Sep 2017 - First UK registration (White). Plate AB17 XYZ." },
        { year: "2017", label: "Keeper 1 acquired (first registered keeper)." },
        { year: "2018", label: "Mar 2018 - Imported from Germany marker recorded (parallel import)." },
        { year: "2018", label: "Sep 2018 - MOT pass 12,410 mi. Colour still White." },
        { year: "2019", label: "Feb 2019 - Colour change White -> Blue recorded." },
        { year: "2019", label: "Apr 2019 - Keeper 2 (quick change after ~19 months)." },
        { year: "2019", label: "May 2019 - MOT pass 27,880 mi." },
        { year: "2019", label: "Nov 2019 - Category N insurance loss (older secondary record)." },
        { year: "2020", label: "Jan 2020 - Plate change AB17 XYZ -> M3 BMV." },
        { year: "2020", label: "Jun 2020 - MOT pass 44,102 mi. Keeper 3." },
        { year: "2020", label: "04 Aug 2020 - Reported stolen (Metropolitan Police)." },
        { year: "2020", label: "19 Aug 2020 - Recovered. Historical theft closed." },
        { year: "2020", label: "Oct 2020 - Temporary export marker recorded." },
        { year: "2021", label: "Jan 2021 - Returned / re-registered in UK after export period." },
        { year: "2021", label: "17 Feb 2021 - Category S write-off (front structural / suspension)." },
        { year: "2021", label: "May 2021 - Keeper 4 after salvage return-to-road." },
        { year: "2021", label: "Jul 2021 - MOT fail then pass 62,990 mi (dangerous tyre / brakes)." },
        { year: "2022", label: "Mar 2022 - Colour change Blue -> Black. Plate M3 BMV -> LK67 ABC." },
        { year: "2022", label: "Keeper 5 and Keeper 6 within 4 months (clustered changes)." },
        { year: "2022", label: "Aug 2022 - MOT pass 78,450 mi." },
        { year: "2023", label: "Sep 2023 - MOT fail (tyre/headlamp) then pass 94,210 mi." },
        { year: "2024", label: "Jan 2024 - MOT 108,750 mi." },
        { year: "2024", label: "12 Jun 2024 - HP finance starts (Example Motor Finance Ltd, TEST-HP-849201)." },
        { year: "2024", label: "Jun 2024 - MOT 72,300 mi - MAJOR MILEAGE ROLLBACK (~36,450 mi)." },
        { year: "2024", label: "Dec 2024 - MOT 83,100 mi. Plate LK67 ABC -> TEST123." },
        { year: "2025", label: "14 Mar 2025 - V5C issued. Current keeper (keeper 7) from Mar 2025." },
        { year: "2025", label: "Sep 2025 - MOT fail (dangerous disc / brake imbalance / spring / emissions) then pass 101,880 mi." },
        { year: "2026", label: "Mar 2026 - MOT pass 117,450 mi." },
        { year: "2026", label: "Oct 2026 - MOT pass 128,742 mi (current mileage). Outstanding HP still open." },
      ],
    },
    mileageConsistency: {
      status: "Needs review",
      detail:
        "MAJOR MILEAGE DISCREPANCY. Reading fell from 108,750 miles (16 Jan 2024) to 72,300 miles (20 Jun 2024): approximate rollback 36,450 miles. Subsequent readings rise again (83,100 -> 101,880 -> 117,450 -> 128,742). Treat odometer history as unreliable until independently verified. Twelve mileage points included in this synthetic fixture.",
    },
  };
}

async function loadAssets() {
  const iconPngs: Partial<Record<(typeof ICON_NAMES)[number], Uint8Array>> = {};
  for (const name of ICON_NAMES) {
    try {
      iconPngs[name] = new Uint8Array(
        await fs.readFile(path.join(ICON_DIR, `${name}.png`)),
      );
    } catch {
      // optional
    }
  }
  let plateFontBytes: Uint8Array | null = null;
  try {
    plateFontBytes = new Uint8Array(await fs.readFile(FONT_PATH));
  } catch {
    plateFontBytes = null;
  }
  let imagePng: Uint8Array | null = null;
  try {
    const filePath = path.join(process.cwd(), "public", IMAGE_SRC.replace(/^\//, ""));
    const sharp = (await import("sharp")).default;
    imagePng = new Uint8Array(
      await sharp(filePath).trim({ background: "#ffffff" }).png().toBuffer(),
    );
  } catch {
    imagePng = null;
  }
  return { iconPngs, plateFontBytes, imagePng };
}

async function main() {
  const vehicle = buildVehicle();
  const premium = buildPremium();
  const assets = await loadAssets();

  const bytes = await generateFullReportPdf(vehicle, {
    premium,
    iconPngs: assets.iconPngs,
    plateFontBytes: assets.plateFontBytes,
    imagePng: assets.imagePng,
    generatedAt: new Date("2026-10-31T12:00:00Z"),
    baseUrl: "https://autoviewer.co.uk",
  });

  await fs.mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
  await fs.writeFile(OUTPUT_FILE, bytes);

  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPageCount();
  const advisoryCount = vehicle.motTests.reduce((n, t) => n + t.defects.length, 0);
  const failCount = vehicle.motTests.filter((t) => t.testResult === "FAIL").length;

  console.log(
    JSON.stringify(
      {
        filePath: OUTPUT_FILE,
        pages,
        registration: vehicle.summary.displayRegistration,
        motTests: vehicle.motTests.length,
        motFails: failCount,
        mileagePoints: vehicle.mileageHistory.length,
        advisoriesAndDefects: advisoryCount,
        keepers: premium.keepers.count,
        timelineEvents: premium.keepers.timeline.length,
        recalls: vehicle.recalls.items.length,
        buyerScore: vehicle.buyerScore?.score,
        finance: premium.finance.status,
        writeOff: premium.writeOff.status,
        stolen: premium.stolen.status,
        demoMarker: vehicle.summary.isDemo,
        notes: [
          "Rendered via generateFullReportPdf (production paid PDF path).",
          "Separate valuation/plate/colour/import/buyer-score panels are not first-class PDF sections; packed into premium detail strings + dense keeper timeline.",
          "Buyer Score is on VehicleRecord but full-pdf does not draw a score widget - narrative includes 12/100.",
        ],
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
