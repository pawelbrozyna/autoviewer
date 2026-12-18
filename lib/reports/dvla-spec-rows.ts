import {
  formatCo2Emissions,
  ulezStatusLabel,
  ulezStatusNote,
} from "@/lib/vehicle/dvla-fields";
import { statusLabel } from "@/lib/vehicle/missing-data";
import type { VehicleRecord } from "@/types/vehicle";

type FormatDate = (value?: string | null) => string;

/**
 * Extra DVLA-backed specification rows shared by HTML and PDF reports.
 * Only includes values that are present. Never invents ULEZ compliance.
 */
export function dvlaSpecificationRows(
  vehicle: VehicleRecord,
  formatDate: FormatDate,
): Array<[string, string]> {
  const { details, summary } = vehicle;
  const fuel = summary.fuelType || details.fuelType;
  const rows: Array<[string, string | null | undefined]> = [
    ["CO2", formatCo2Emissions(details.co2Emissions, fuel)],
    ["Euro status", details.euroStatus],
    ["First registered", formatDate(details.monthOfFirstRegistration)],
    ["UK registered", formatDate(details.ukRegistrationMonth)],
    ["V5C issued", formatDate(details.dateOfLastV5CIssued)],
    [
      "Marked for export",
      details.markedForExport === true
        ? "Yes"
        : details.markedForExport === false
          ? "No"
          : null,
    ],
    ["Wheelplan", details.wheelplan],
    ["Type approval", details.typeApproval],
    [
      "Revenue weight",
      details.revenueWeight != null
        ? `${details.revenueWeight.toLocaleString("en-GB")} kg`
        : null,
    ],
    ["Real driving emissions", details.realDrivingEmissions],
    ["Tax status", statusLabel(summary.tax.status)],
  ];

  return rows.filter(
    (item): item is [string, string] =>
      typeof item[1] === "string" &&
      item[1].length > 0 &&
      item[1] !== "Not available",
  );
}

export function ulezFactValue(euroStatus?: string | null): string {
  return ulezStatusLabel(euroStatus);
}

export { ulezStatusNote };
