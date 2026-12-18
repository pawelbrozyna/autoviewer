import type { TaxStatus, TaxStatusValue } from "@/types/vehicle";
import { yearFromVehicleDate } from "@/lib/vehicle/year";

export type MotStatusValue =
  | "Valid"
  | "Expired"
  | "No MOT"
  | "First MOT due"
  | "Unknown";

export type MotStatus = {
  status: MotStatusValue;
  expiryDate?: string | null;
};

/** Category hints safe for the image matcher. Never saloon/estate/hatch guesses. */
export type DvlaCategoryHint = "motorcycle" | "scooter" | "van";

/** True zero-emission fuels only. Hybrid / hybrid electric stay excluded. */
const ZERO_EMISSION_FUEL =
  /^(?:electric(?:ity)?|ev|hydrogen|fuel\s*cell)(?:\s|\(|$)/i;

/**
 * Tax status from DVLA VES. Match whole tokens only.
 * Never use includes("taxed"), which incorrectly matches "Untaxed".
 */
export function mapTaxStatus(raw?: string | null): TaxStatus {
  const value = normalizeStatusToken(raw);
  if (!value) return { status: "Unknown" };

  if (value === "sorn" || value === "statutory off road notification") {
    return { status: "SORN", dueDate: null };
  }
  if (
    value === "untaxed" ||
    value === "not taxed" ||
    value === "tax not paid" ||
    value === "no tax"
  ) {
    return { status: "Untaxed" };
  }
  if (value === "taxed" || value === "tax paid") {
    return { status: "Taxed" };
  }
  return { status: "Unknown" };
}

/**
 * MOT status from DVLA raw text and/or an expiry date.
 * "No details held" and similar phrases are Unknown, never Valid.
 * "Not valid" is Expired. Expiry dates only decide Valid vs Expired when
 * the raw status is explicitly Valid, or when there is no raw status at all.
 */
export function mapMotStatus(
  expiry?: string | null,
  raw?: string | null,
): MotStatus {
  const value = normalizeStatusToken(raw);
  const expiryDate = expiry ?? null;

  if (value) {
    if (
      value === "not valid" ||
      value === "invalid" ||
      value === "expired" ||
      value === "mot not valid"
    ) {
      return { status: "Expired", expiryDate };
    }
    if (
      value === "no details held by dvla" ||
      value === "no details held" ||
      value === "no results returned" ||
      value === "no result returned" ||
      value === "no mot details held" ||
      value === "not available"
    ) {
      // Ignore the phrase. An MOT expiry from history may still decide Valid/Expired.
      return statusFromExpiry(expiryDate, "Unknown");
    }
    if (value === "valid" || value === "mot valid") {
      return statusFromExpiry(expiryDate, "Valid");
    }
    // Unrecognised DVLA wording: do not invent Valid from the phrase alone.
    return statusFromExpiry(expiryDate, "Unknown");
  }

  return statusFromExpiry(expiryDate, "Unknown");
}

function statusFromExpiry(
  expiryDate: string | null,
  whenMissing: MotStatusValue,
): MotStatus {
  if (!expiryDate) return { status: whenMissing, expiryDate: null };
  const exp = new Date(expiryDate).getTime();
  if (Number.isNaN(exp)) return { status: whenMissing, expiryDate };
  return {
    status: exp >= Date.now() ? "Valid" : "Expired",
    expiryDate,
  };
}

export function isZeroEmissionFuel(fuelType?: string | null): boolean {
  return Boolean(fuelType && ZERO_EMISSION_FUEL.test(fuelType));
}

/**
 * CO2 for display and reports. A recorded 0 is kept only for confirmed
 * zero-emission fuels. Otherwise 0 means "not provided" and becomes null.
 */
export function displayCo2Emissions(
  co2: number | null | undefined,
  fuelType?: string | null,
): number | null {
  if (co2 == null || !Number.isFinite(co2)) return null;
  if (co2 > 0) return co2;
  if (co2 === 0 && isZeroEmissionFuel(fuelType)) return 0;
  return null;
}

export function formatCo2Emissions(
  co2: number | null | undefined,
  fuelType?: string | null,
): string | null {
  const value = displayCo2Emissions(co2, fuelType);
  if (value == null) return null;
  return `${value} g/km`;
}

export type RegistrationMonths = {
  /** Original first registration month (YYYY-MM), aligned with manufacture when possible. */
  monthOfFirstRegistration: string | null;
  /** UK registration month when it differs from the original (typical grey import). */
  ukRegistrationMonth: string | null;
};

function toYearMonth(value?: string | null): string | null {
  if (!value) return null;
  const match = value.trim().match(/^(\d{4})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}` : null;
}

/**
 * Split original first registration from a later UK registration for imports.
 * When DVLA's month is more than one year away from manufacture year, treat it
 * as the UK date and prefer DVSA/manufacture dates for the original month.
 */
export function resolveRegistrationMonths(input: {
  dvlaMonthOfFirstRegistration?: string | null;
  manufactureDate?: string | null;
  dvsaRegistrationDate?: string | null;
  firstUsedDate?: string | null;
  yearOfManufacture?: number | null;
}): RegistrationMonths {
  const dvlaMonth = toYearMonth(input.dvlaMonthOfFirstRegistration);
  const candidates = [
    input.dvsaRegistrationDate,
    input.firstUsedDate,
    input.manufactureDate,
  ]
    .map(toYearMonth)
    .filter((value): value is string => Boolean(value));

  const manufactureYear = input.yearOfManufacture ?? null;
  const aligned = candidates.find((month) => {
    const year = yearFromVehicleDate(month);
    return (
      year != null &&
      manufactureYear != null &&
      Math.abs(year - manufactureYear) <= 1
    );
  });

  const dvlaYear = dvlaMonth ? yearFromVehicleDate(dvlaMonth) : null;
  const dvlaLooksLikeUkImport =
    dvlaMonth != null &&
    manufactureYear != null &&
    dvlaYear != null &&
    Math.abs(dvlaYear - manufactureYear) > 1;

  if (dvlaLooksLikeUkImport) {
    const original =
      aligned ??
      candidates[0] ??
      (manufactureYear != null
        ? `${manufactureYear}-${(input.manufactureDate?.match(/^\d{4}-(\d{2})/)?.[1] ?? "01")}`
        : null);
    const uk =
      original && dvlaMonth === original ? null : dvlaMonth;
    return {
      monthOfFirstRegistration: original,
      ukRegistrationMonth: uk,
    };
  }

  const original = aligned ?? dvlaMonth ?? candidates[0] ?? null;
  return {
    monthOfFirstRegistration: original,
    ukRegistrationMonth: null,
  };
}

/**
 * Safe matcher category from DVLA type approval / wheelplan only.
 * Does not infer car body styles (saloon, estate, hatchback, SUV).
 */
export function categoryHintFromDvla(input: {
  typeApproval?: string | null;
  wheelplan?: string | null;
}): DvlaCategoryHint | null {
  const approval = (input.typeApproval ?? "").trim().toUpperCase();
  const plan = (input.wheelplan ?? "").trim().toUpperCase();

  if (/\b2\s*WHEEL\b/.test(plan) || /^L3\b/.test(approval) || approval === "L3") {
    return "motorcycle";
  }
  if (/^L[12]\b/.test(approval) || approval === "L1" || approval === "L2") {
    return "scooter";
  }
  if (/^N1\b/.test(approval) || approval === "N1") {
    return "van";
  }
  return null;
}

/**
 * ULEZ copy for reports. Euro status alone never confirms compliance.
 */
export function ulezStatusLabel(euroStatus?: string | null): string {
  void euroStatus;
  return "Not confirmed";
}

export function ulezStatusNote(): string {
  return "ULEZ is not confirmed from Euro status alone. Check TfL for this vehicle.";
}

function normalizeStatusToken(raw?: string | null): string {
  return (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_/]+/g, " ")
    .replace(/\s+/g, " ");
}

export function isKnownTaxStatus(status: TaxStatusValue): boolean {
  return status !== "Unknown";
}
