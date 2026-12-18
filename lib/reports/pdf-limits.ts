import type { MotDefectType, MotTest, VehicleRecord } from "@/types/vehicle";

export const FREE_PDF_PAGE_LIMIT = 2;
export const FREE_MOT_LIMIT = 6;
export const FREE_MILEAGE_LIMIT = 6;
export const FREE_ADVISORY_LIMIT = 4;
export const FREE_SPEC_LIMIT = 10;
/** Paid reports include every row; these are unused for truncation. */
export const PAID_MOT_LIMIT = Number.MAX_SAFE_INTEGER;
export const PAID_MILEAGE_LIMIT = Number.MAX_SAFE_INTEGER;
export const PAID_ADVISORY_LIMIT = Number.MAX_SAFE_INTEGER;
export const PAID_SPEC_LIMIT = Number.MAX_SAFE_INTEGER;

export interface PdfHistorySlice<T> {
  shown: T[];
  hidden: number;
  note: string | null;
}

export function sortMotNewestFirst(tests: MotTest[]): MotTest[] {
  return [...tests].sort(
    (a, b) =>
      new Date(b.completedDate).getTime() -
      new Date(a.completedDate).getTime(),
  );
}

export function sliceNewest<T>(
  items: T[],
  limit: number,
  noteForHidden: (hidden: number, shown: number) => string,
): PdfHistorySlice<T> {
  const shown = items.slice(0, limit);
  const hidden = Math.max(0, items.length - shown.length);
  return {
    shown,
    hidden,
    note: hidden > 0 ? noteForHidden(hidden, shown.length) : null,
  };
}

/** Return every row with no truncation note (Full Report). */
export function allRowsForPdf<T>(items: T[]): PdfHistorySlice<T> {
  return { shown: items, hidden: 0, note: null };
}

export function motRowsForFreePdf(tests: MotTest[]): PdfHistorySlice<MotTest> {
  return sliceNewest(
    sortMotNewestFirst(tests),
    FREE_MOT_LIMIT,
    (hidden) => `+ ${hidden} earlier MOT records available online`,
  );
}

export function motRowsForPaidPdf(tests: MotTest[]): PdfHistorySlice<MotTest> {
  return allRowsForPdf(sortMotNewestFirst(tests));
}

export function mileageRowsForPdf<T>(
  rows: T[],
  limit: number,
): PdfHistorySlice<T> {
  if (!Number.isFinite(limit) || limit >= rows.length) {
    return allRowsForPdf(rows);
  }
  return sliceNewest(
    rows,
    limit,
    (hidden) => `+ ${hidden} earlier mileage readings available online`,
  );
}

/** Short group header, for example "02 Oct 2026". Month-only values omit the day. */
export function shortAdvisoryDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value.length === 7 ? `${value}-01T12:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: value.length === 7 ? undefined : "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export interface AdvisoryDateGroup<T> {
  dateLabel: string | null;
  items: T[];
}

/** Keep the existing row order. Adjacent rows that share a date become one group. */
export function groupAdvisoriesByDate<T extends { date?: string | null }>(
  items: T[],
): AdvisoryDateGroup<T>[] {
  const groups: AdvisoryDateGroup<T>[] = [];
  for (const item of items) {
    const dateLabel = shortAdvisoryDate(item.date);
    const last = groups[groups.length - 1];
    if (last && last.dateLabel === dateLabel) last.items.push(item);
    else groups.push({ dateLabel, items: [item] });
  }
  return groups;
}

export const MOT_NOTES_EMPTY =
  "No MOT advisories recorded in the available history.";

export interface ReportNoteItem {
  badge: string;
  text: string;
  date?: string | null;
}

export interface ReportNotesSection {
  motGroups: AdvisoryDateGroup<ReportNoteItem>[];
  motEmpty: string | null;
  motHiddenNote: string | null;
  otherNotes: ReportNoteItem[];
}

function motBadge(type: string): string {
  if (type === "ADVISORY" || type === "MAJOR" || type === "DANGEROUS") return type;
  if (type === "MINOR" || type === "PRS") return type;
  return "OTHER";
}

/**
 * MOT defects stay in dated groups. Recalls, buyer score and data notes stay
 * in a separate list so they are not presented as MOT advisories.
 */
export function buildReportNotes(
  vehicle: VehicleRecord,
  motLimit: number,
): ReportNotesSection {
  const motItems: ReportNoteItem[] = collectAdvisories(vehicle).map((item) => ({
    badge: motBadge(item.type),
    text: item.text,
    date: item.date,
  }));
  const motSlice = advisoryRowsForPdf(motItems, motLimit);
  const otherNotes: ReportNoteItem[] = [
    ...(vehicle.recalls.dataAvailable !== false && vehicle.recalls.hasOpenRecalls
      ? vehicle.recalls.items.map((item) => ({
          badge: "RECALL",
          text: item.title,
        }))
      : []),
    ...(vehicle.buyerScore?.score != null
      ? [
          {
            badge: "BUYER SCORE",
            text: `${vehicle.buyerScore.score}/100 - ${vehicle.buyerScore.label ?? "Available history assessed"}`,
          },
        ]
      : []),
    {
      badge: "ULEZ",
      text: "ULEZ is not confirmed from Euro status alone. Check TfL for this vehicle.",
    },
    ...vehicle.dataQuality.notes.slice(0, 2).map((note) => ({
      badge: "DATA NOTE",
      text: note,
    })),
  ];
  return {
    motGroups: groupAdvisoriesByDate(motSlice.shown),
    motEmpty: motItems.length === 0 ? MOT_NOTES_EMPTY : null,
    motHiddenNote:
      motSlice.hidden > 0
        ? `+ ${motSlice.hidden} further MOT advisories in the online report`
        : null,
    otherNotes,
  };
}

export function advisoryRowsForPdf<T>(
  rows: T[],
  limit: number,
): PdfHistorySlice<T> {
  if (!Number.isFinite(limit) || limit >= rows.length) {
    return allRowsForPdf(rows);
  }
  return sliceNewest(
    rows,
    limit,
    (hidden) =>
      `+ ${hidden} further advisories or notes in the online report`,
  );
}

export function collectAdvisories(vehicle: VehicleRecord) {
  return vehicle.motTests
    .slice()
    .sort(
      (a, b) =>
        new Date(b.completedDate).getTime() -
        new Date(a.completedDate).getTime(),
    )
    .flatMap((test) => {
      const described = test.defects.flatMap((defect) =>
        defect.text
          ? [
              {
                date: test.completedDate,
                type: defect.type,
                text: defect.text,
                dangerous: defect.dangerous,
              },
            ]
          : [],
      );
      const undescribedCounts = new Map<MotDefectType, number>();
      for (const defect of test.defects) {
        if (defect.text) continue;
        undescribedCounts.set(
          defect.type,
          (undescribedCounts.get(defect.type) ?? 0) + 1,
        );
      }
      const countOnly = [...undescribedCounts].map(([type, count]) => ({
        date: test.completedDate,
        type,
        text: `${count} item${count === 1 ? "" : "s"} recorded`,
        dangerous: false,
      }));
      return [...described, ...countOnly];
    });
}
