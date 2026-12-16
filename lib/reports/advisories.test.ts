import assert from "node:assert/strict";
import { mapDvsaMotTests } from "@/lib/api/dvsa";
import {
  buildReportNotes,
  collectAdvisories,
  groupAdvisoriesByDate,
  MOT_NOTES_EMPTY,
} from "@/lib/reports/pdf-limits";
import type { VehicleRecord } from "@/types/vehicle";

function run(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS  ${name}`);
  } catch (error) {
    console.error(`FAIL  ${name}`);
    throw error;
  }
}

const vehicleWith = (motTests: VehicleRecord["motTests"]) =>
  ({ motTests }) as VehicleRecord;

run("DVSA advisory text passes through unchanged", () => {
  const [test] = mapDvsaMotTests([
    {
      completedDate: "2026-05-21T09:44:46.000Z",
      testResult: "PASSED",
      defects: [
        {
          type: "ADVISORY",
          dangerous: false,
          text: "Nearside Front Tyre worn close to legal limit/worn on edge (5.2.3 (e))",
        },
      ],
    },
  ]);
  assert.deepEqual(collectAdvisories(vehicleWith([test])), [
    {
      date: "2026-05-21T09:44:46.000Z",
      type: "ADVISORY",
      text: "Nearside Front Tyre worn close to legal limit/worn on edge (5.2.3 (e))",
      dangerous: false,
    },
  ]);
});

run("missing DVSA text is never replaced with invented wording", () => {
  const [test] = mapDvsaMotTests([
    {
      completedDate: "2025-05-29T10:47:22.000Z",
      testResult: "PASSED",
      defects: [{ type: "ADVISORY" }, { type: "ADVISORY", text: "  " }, { type: "MAJOR" }],
    },
  ]);
  assert.deepEqual(
    test.defects.map((d) => d.text),
    [null, null, null],
  );
  assert.deepEqual(collectAdvisories(vehicleWith([test])), [
    { date: "2025-05-29T10:47:22.000Z", type: "ADVISORY", text: "2 items recorded", dangerous: false },
    { date: "2025-05-29T10:47:22.000Z", type: "MAJOR", text: "1 item recorded", dangerous: false },
  ]);
});

run("advisory rows group by date without repeating it on each item", () => {
  const groups = groupAdvisoriesByDate([
    { date: "2026-10-02T09:00:00.000Z", type: "ADVISORY", text: "Nearside front tyre worn close to legal limit" },
    { date: "2026-10-02T09:00:00.000Z", type: "MAJOR", text: "Offside rear brake disc worn" },
    { date: "2026-03-14", type: "ADVISORY", text: "Front brake pads wearing thin" },
    { date: "", type: "Data note", text: "Demo data" },
  ]);
  assert.deepEqual(
    groups.map((group) => ({
      dateLabel: group.dateLabel,
      types: group.items.map((item) => item.type),
    })),
    [
      { dateLabel: "02 Oct 2026", types: ["ADVISORY", "MAJOR"] },
      { dateLabel: "14 Mar 2026", types: ["ADVISORY"] },
      { dateLabel: null, types: ["Data note"] },
    ],
  );
});

run("notes keep MOT defects separate from recalls, score and data notes", () => {
  const notes = buildReportNotes(
    {
      motTests: [
        {
          completedDate: "2026-06-01",
          expiryDate: null,
          testResult: "PASS",
          odometerValue: 1,
          odometerUnit: "mi",
          motTestNumber: null,
          defects: [
            { type: "ADVISORY", text: "Tyre worn", dangerous: false },
            { type: "MAJOR", text: "Brake disc worn", dangerous: false },
          ],
        },
      ],
      recalls: {
        hasOpenRecalls: true,
        count: 1,
        items: [{ title: "Camera software", description: "", date: "2024-06-01", status: "Open" }],
        sourceNote: "",
      },
      buyerScore: { score: 88, label: "Good history", reasons: [] },
      dataQuality: { sources: [], notes: ["Demo data"] },
    } as unknown as VehicleRecord,
    10,
  );
  assert.equal(notes.motEmpty, null);
  assert.equal(notes.motGroups[0]?.dateLabel, "01 Jun 2026");
  assert.deepEqual(
    notes.motGroups[0]?.items.map((item) => item.badge),
    ["ADVISORY", "MAJOR"],
  );
  assert.deepEqual(
    notes.otherNotes.map((item) => item.badge),
    ["RECALL", "BUYER SCORE", "DATA NOTE"],
  );
  assert.equal(notes.otherNotes[1]?.text, "88/100 - Good history");
});

run("empty MOT history does not label other notes as advisories", () => {
  const notes = buildReportNotes(
    {
      motTests: [],
      recalls: { hasOpenRecalls: false, count: 0, items: [], sourceNote: "" },
      buyerScore: null,
      dataQuality: { sources: [], notes: ["Demo data"] },
    } as unknown as VehicleRecord,
    4,
  );
  assert.equal(notes.motEmpty, MOT_NOTES_EMPTY);
  assert.deepEqual(notes.motGroups, []);
  assert.deepEqual(
    notes.otherNotes.map((item) => item.badge),
    ["DATA NOTE"],
  );
});

run("tests without defects add no advisory rows", () => {
  const tests = mapDvsaMotTests([
    { completedDate: "2024-06-03T14:19:54.000Z", testResult: "PASSED", defects: [] },
  ]);
  assert.deepEqual(collectAdvisories(vehicleWith(tests)), []);
});
