import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar, Fuel, Settings2 } from "lucide-react";
import {
  CHECKOUT_DATA_AVAILABILITY_NOTE,
  FULL_REPORT_REFUND_NOTE,
  DATA_AVAILABILITY_NOTE,
  FULL_REPORT_CHECKOUT_PATH,
  FULL_REPORT_PRICE,
  fullReportHref,
  isFullReportEligible,
} from "@/lib/full-report";
import {
  FULL_REPORT_UNAVAILABLE_BUTTON,
  FULL_REPORT_UNAVAILABLE_REASON,
} from "@/lib/vehicle/vehicle-category";
import { motDateLabel } from "@/lib/vehicle/mot-status";
import { statusLabel } from "@/lib/vehicle/missing-data";
import { checkedItems } from "@/lib/reports/checked-items";
import { freeReportSummary } from "@/lib/reports/report-summary";
import {
  FREE_ADVISORY_LIMIT,
  FREE_MILEAGE_LIMIT,
  FREE_SPEC_LIMIT,
  buildReportNotes,
  mileageRowsForPdf,
  motRowsForFreePdf,
} from "@/lib/reports/pdf-limits";
import { HomeLink } from "@/components/layout/HomeLink";
import { vehicleColourSwatchStyle } from "@/components/vehicle/VehicleColour";
import { VehicleImageFallback } from "@/components/vehicle/VehicleImageFallback";
import { plateFont } from "@/components/vehicle/plate-font";
import { reportVehicleTitle } from "@/lib/vehicle/report-title";
import type { VehicleRecord } from "@/types/vehicle";

/** Convert PDF points to container-width units (A4 content width = 595pt). */
function pt(value: number) {
  return `${((value / 595) * 100).toFixed(3)}cqw`;
}

function formatPdfDate(value?: string | null) {
  if (!value) return "Not available";
  const date = new Date(value.length === 7 ? `${value}-01T12:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: value.length === 7 ? undefined : "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function ReportIcon({ name, sizePt }: { name: string; sizePt: number }) {
  const size = Math.round((sizePt / 595) * 920);
  return (
    <Image
      src={`/report-icons/${name}.png`}
      alt=""
      width={size}
      height={size}
      className="shrink-0 object-contain"
      style={{ width: pt(sizePt), height: pt(sizePt) }}
      unoptimized
    />
  );
}

function UnlockFullReportButton({
  registration,
  reportId,
  isExample,
  mobileLarge,
  eligible,
}: {
  registration: string;
  reportId: string;
  isExample: boolean;
  mobileLarge: boolean;
  eligible: boolean;
}) {
  if (!eligible) {
    const disabledClass =
      "inline-flex cursor-not-allowed items-center rounded-[6px] border border-[#c5cedc] bg-[#d8dee8] font-bold text-[#5a6a82] shadow-none";
    if (mobileLarge) {
      return (
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="inline-flex min-h-12 cursor-not-allowed items-center gap-2 rounded-[9px] border border-[#c5cedc] bg-[#d8dee8] px-5 text-[15px] font-bold text-[#5a6a82] shadow-none md:min-h-[var(--btn-h)] md:gap-[var(--btn-gap)] md:rounded-[6px] md:px-[var(--btn-px)] md:text-[length:var(--btn-fs)]"
          style={
            {
              "--btn-h": pt(28),
              "--btn-gap": pt(8),
              "--btn-px": pt(18),
              "--btn-fs": pt(10.5),
            } as React.CSSProperties
          }
        >
          {FULL_REPORT_UNAVAILABLE_BUTTON}
        </button>
      );
    }
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        className={disabledClass}
        style={{
          minHeight: pt(28),
          gap: pt(8),
          paddingInline: pt(14),
          fontSize: pt(9.5),
        }}
      >
        {FULL_REPORT_UNAVAILABLE_BUTTON}
      </button>
    );
  }

  const label = `Unlock Full Report - ${FULL_REPORT_PRICE}`;

  return (
    <form action={FULL_REPORT_CHECKOUT_PATH} method="post" className="contents">
      <input type="hidden" name="source" value={isExample ? "example" : "vehicle"} />
      {isExample ? null : (
        <>
          <input type="hidden" name="registration" value={registration} />
          <input type="hidden" name="reportId" value={reportId} />
        </>
      )}
      {mobileLarge ? (
        <UnlockButtonLarge label={label} />
      ) : (
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center rounded-[6px] bg-blue font-bold !text-white shadow-sm transition hover:bg-blue-hover"
          style={{
            minHeight: pt(28),
            gap: pt(8),
            paddingInline: pt(18),
            fontSize: pt(10.5),
          }}
        >
          <ReportIcon name="lock-white" sizePt={13} />
          {label}
        </button>
      )}
    </form>
  );
}

function CheckoutDataNote() {
  return (
    <p
      className="max-w-full text-center leading-snug text-muted"
      style={{ marginTop: pt(6), fontSize: pt(6.5) }}
    >
      {CHECKOUT_DATA_AVAILABILITY_NOTE} {FULL_REPORT_REFUND_NOTE}
    </p>
  );
}

function UnlockButtonLarge({ label }: { label: string }) {
  return (
    <button
      type="submit"
      className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-[9px] bg-blue px-5 text-[15px] font-bold !text-white shadow-sm transition hover:bg-blue-hover md:min-h-[var(--btn-h)] md:gap-[var(--btn-gap)] md:rounded-[6px] md:px-[var(--btn-px)] md:text-[length:var(--btn-fs)]"
      style={
        {
          "--btn-h": pt(28),
          "--btn-gap": pt(8),
          "--btn-px": pt(18),
          "--btn-fs": pt(10.5),
          "--btn-icon": pt(13),
        } as React.CSSProperties
      }
    >
      <Image
        src="/report-icons/lock-white.png"
        alt=""
        width={20}
        height={20}
        className="h-4 w-4 shrink-0 object-contain md:h-[var(--btn-icon)] md:w-[var(--btn-icon)]"
        unoptimized
      />
      {label}
    </button>
  );
}

function SpecFact({
  label,
  value,
  icon,
  noTruncate = false,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  noTruncate?: boolean;
}) {
  return (
    <div className={noTruncate ? "min-w-0" : "min-w-0 [contain:inline-size]"}>
      <p
        className="leading-none text-muted"
        style={{ fontSize: pt(7.8) }}
      >
        {label}
      </p>
      <div
        className="flex min-w-0 items-center"
        style={{ marginTop: pt(4), gap: pt(5) }}
      >
        {icon}
        <p
          className={`font-bold leading-none text-navy ${noTruncate ? "whitespace-nowrap" : "min-w-0 truncate"}`}
          style={{ fontSize: pt(10.5) }}
          title={value}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

function statusColor(value: string) {
  return value === "Valid" || value === "Taxed" || value === "Yes"
    ? "text-success"
    : "text-navy";
}

function motResultColor(result: string) {
  if (result === "PASS") return "text-success";
  if (result === "FAIL") return "text-danger";
  return "text-warning";
}

function noteBadgeClass(badge: string) {
  if (badge === "MAJOR" || badge === "DANGEROUS") return "bg-danger-bg text-danger";
  if (badge === "BUYER SCORE" || badge === "DATA NOTE" || badge === "OTHER") {
    return "bg-[#ecf0f5] text-navy";
  }
  return "bg-warning-bg text-warning";
}

function SectionCard({
  title,
  children,
  headerExtra,
  tone = "default",
  className = "",
  marginTopPt = 12,
}: {
  title: string;
  children: React.ReactNode;
  headerExtra?: React.ReactNode;
  tone?: "default" | "amber";
  className?: string;
  marginTopPt?: number;
}) {
  const amber = tone === "amber";
  return (
    <section
      className={`overflow-hidden rounded-[6px] border ${
        amber ? "border-[#f0d9a0] bg-[#fffdf8]" : "border-border bg-white"
      } ${className}`}
      style={{ marginTop: pt(marginTopPt) }}
    >
      <div
        className={`flex items-center border-b ${
          amber
            ? "border-[#f0d9a0] bg-[#fff5d6]"
            : "border-border bg-[#ecf0f5]"
        }`}
        style={{ minHeight: pt(26), gap: pt(10), paddingInline: pt(12) }}
      >
        <h4
          className="min-w-0 flex-1 truncate font-bold text-navy"
          style={{ fontSize: pt(12.5) }}
        >
          {title}
        </h4>
        {headerExtra}
      </div>
      {children}
    </section>
  );
}

export type FreeReportHtmlMode = "preview" | "full";

/**
 * Continuous HTML recreation of the free AutoViewer PDF report.
 * `preview` = homepage crop of page 1. `full` = entire report, no page breaks.
 */
export function FreeReportHtml({
  vehicle,
  mode = "full",
}: {
  vehicle: VehicleRecord;
  mode?: FreeReportHtmlMode;
}) {
  const { summary, details } = vehicle;
  const generatedAt = summary.isDemo
    ? new Date("2026-09-20T12:00:00Z")
    : new Date();
  const generatedDate = generatedAt.toLocaleDateString("en-GB");
  const reportId = `AV-${summary.registration}-${generatedAt
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "")}`;
  const upgradeHref = fullReportHref(summary.registration);
  const fullReportEligible = isFullReportEligible(summary.vehicleCategory);
  const summaryState = freeReportSummary(vehicle);
  const { title: vehicleTitle, variant } = reportVehicleTitle(summary);
  const colourValue = summary.colour?.trim() || details.colour?.trim() || null;
  const fuelValue = summary.fuelType?.trim() || details.fuelType?.trim() || null;
  const transmissionValue =
    summary.transmission?.trim() || details.transmission?.trim() || null;
  const firstRegisteredValue = formatPdfDate(details.monthOfFirstRegistration);
  const isPreview = mode === "preview";

  const facts: Array<{ label: string; value: string; icon: string }> = [
    {
      label: "MOT status",
      value: statusLabel(summary.motStatus.status),
      icon: "shield-check",
    },
    {
      label: "Mileage",
      value:
        summary.latestMileage != null
          ? `${summary.latestMileage.toLocaleString("en-GB")} miles`
          : "Not available",
      icon: "mileage",
    },
    {
      label: motDateLabel(summary.motStatus.status, "MOT expiry date"),
      value: formatPdfDate(summary.motStatus.expiryDate),
      icon: "calendar",
    },
    {
      label: "Engine size",
      value:
        summary.engineCapacity != null
          ? `${summary.engineCapacity.toLocaleString("en-GB")} cc`
          : "Not available",
      icon: "engine",
    },
    { label: "Tax status", value: statusLabel(summary.tax.status), icon: "car" },
    {
      label: "CO2 emissions",
      value:
        details.co2Emissions != null
          ? `${details.co2Emissions} g/km`
          : "Not available",
      icon: "co2",
    },
    {
      label: "Tax due date",
      value: formatPdfDate(summary.tax.dueDate),
      icon: "calendar",
    },
    {
      label: "Euro status",
      value: details.euroStatus ?? "Not available",
      icon: "leaf",
    },
    {
      label: "Overall score",
      value:
        vehicle.buyerScore?.score != null
          ? `${vehicle.buyerScore.score}/100`
          : "Not available",
      icon: "info",
    },
    { label: "ULEZ status", value: "Not checked", icon: "check" },
  ];

  const checks = checkedItems(vehicle);

  const lockedItems = [
    {
      title: "Finance check",
      detail: "Outstanding finance, hire purchase",
      icon: "pound",
    },
    {
      title: "Write-off check",
      detail: "Insurance write-off history",
      icon: "document",
    },
    {
      title: "Stolen check",
      detail: "Stolen vehicle database check",
      icon: "car",
    },
    {
      title: "Previous owners",
      detail: "Number of keepers and history",
      icon: "user",
    },
    {
      title: "Keeper changes",
      detail: "Timeline of registered keepers",
      icon: "history",
    },
    {
      title: "Recall check",
      detail: "Manufacturer safety recalls",
      icon: "wrench",
    },
  ] as const;

  const motSlice = motRowsForFreePdf(vehicle.motTests);
  const mileageSlice = mileageRowsForPdf(
    [...vehicle.mileageHistory].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    ),
    FREE_MILEAGE_LIMIT,
  );
  const reportNotes = buildReportNotes(vehicle, FREE_ADVISORY_LIMIT);
  const specifications = [
    ["Colour", details.colour],
    [
      "Engine",
      details.engineCapacity != null
        ? `${details.engineCapacity.toLocaleString("en-GB")} cc`
        : null,
    ],
    ["Fuel", details.fuelType],
    ["Transmission", details.transmission],
    ["Power", summary.powerBhp != null ? `${summary.powerBhp} bhp` : null],
    [
      "CO2",
      details.co2Emissions != null ? `${details.co2Emissions} g/km` : null,
    ],
    ["Euro status", details.euroStatus],
    ["MOT test number", motSlice.shown[0]?.motTestNumber ?? null],
    ["First registered", formatPdfDate(details.monthOfFirstRegistration)],
    ["Tax status", statusLabel(summary.tax.status)],
    [
      motDateLabel(summary.motStatus.status, "MOT expiry"),
      formatPdfDate(summary.motStatus.expiryDate),
    ],
    ["V5C issued", formatPdfDate(details.dateOfLastV5CIssued)],
    ["Wheelplan", details.wheelplan],
    ["Type approval", details.typeApproval],
  ].filter(
    (item): item is [string, string] =>
      typeof item[1] === "string" && item[1].length > 0 && item[1] !== "Not available",
  );

  const reportBody = (
    <article
      className="w-full bg-white text-navy"
      style={{
        paddingLeft: pt(34),
        paddingRight: pt(34),
        paddingTop: pt(22),
        paddingBottom: isPreview ? undefined : pt(28),
      }}
      aria-label="AutoViewer free vehicle report"
    >
      <header
        className="flex items-start justify-between gap-4 border-b-[1.4px] border-blue max-md:relative max-md:z-20 max-md:[--header-lift:4px]"
        style={{ paddingBottom: `calc(${pt(10)} - var(--header-lift, 0px))` }}
      >
        <div className="min-w-0">
          <p
            className="font-extrabold leading-none tracking-tight"
            style={{ fontSize: pt(22) }}
          >
            <HomeLink aria-label="AutoViewer home">
              Auto<span className="text-blue">Viewer</span>
            </HomeLink>
          </p>
          <div
            className="flex flex-wrap items-center gap-2 leading-none"
            style={{ marginTop: pt(2) }}
          >
            <p
              className="font-semibold uppercase tracking-[0.08em] text-muted leading-none"
              style={{ fontSize: pt(6.2) }}
            >
              Clearer cars. Brighter decisions.
            </p>
            {summary.isDemo ? (
              <span
                className="rounded-[3px] border border-border bg-[#edf5ff] font-bold uppercase tracking-[0.04em] text-blue leading-none"
                style={{
                  fontSize: pt(6.5),
                  paddingInline: pt(8),
                  paddingBlock: pt(2),
                }}
              >
                Demo data
              </span>
            ) : null}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-bold leading-none" style={{ fontSize: pt(15) }}>
            Vehicle Report
          </p>
          <p
            className="leading-snug text-muted"
            style={{ marginTop: pt(4), fontSize: pt(7.8) }}
          >
            Report ID&nbsp;&nbsp;{reportId}
            <br />
            Generated&nbsp;&nbsp;{generatedDate}
          </p>
        </div>
      </header>

      <div
        className="relative overflow-visible"
        style={{ marginTop: pt(10), minHeight: pt(184) }}
      >
        <div className="absolute inset-y-0 right-0 w-[55%] max-md:-translate-x-1.5">
          {summary.imageSrc ? (
            <>
              <Image
                src={summary.imageSrc}
                alt={vehicleTitle}
                fill
                sizes="(max-width: 768px) 58vw, 500px"
                className="origin-center translate-y-[-8%] scale-90 object-contain object-center max-md:scale-[1.035]"
                priority
              />
              <p
                className="absolute inset-x-0 z-30 px-1 text-right text-muted max-md:translate-x-1.5 max-md:translate-y-1 max-md:pr-0"
                style={{
                  bottom: pt(34),
                  fontSize: pt(7),
                  lineHeight: 1.3,
                }}
              >
                Illustrative image. Registered colour:{" "}
                <span className="font-bold text-navy">
                  {colourValue || "Not available"}
                </span>
                .
              </p>
            </>
          ) : (
            <VehicleImageFallback
              className="absolute inset-0 -translate-y-[8%] scale-90 max-md:scale-[1.035]"
            />
          )}
        </div>

        <h3
          className="relative z-10 whitespace-nowrap font-bold leading-none text-navy"
          style={{
            paddingTop: pt(4),
            fontSize: pt(16),
            maxWidth: "96%",
            overflow: "visible",
          }}
          title={vehicleTitle}
        >
          {vehicleTitle}
        </h3>

        <div
          className="relative z-10 min-w-0"
          style={{ marginTop: pt(10), maxWidth: "48%" }}
        >
          <span
            style={{
              minHeight: pt(38),
              minWidth: pt(150),
              paddingInline: pt(15),
              fontSize: pt(29),
            }}
            className={`${plateFont.className} inline-flex items-center justify-center rounded-[5px] border-black bg-[#fac023] font-semibold leading-none tracking-[0.04em] text-black border-[1.5px] pb-px md:border-[2.5px] md:pb-0`}
          >
            <span className="inline-block md:translate-y-[-2px]">
              {summary.displayRegistration}
            </span>
          </span>

          <div
            className="grid"
            style={{
              marginTop: pt(12),
              columnGap: pt(12),
              gridTemplateColumns: "minmax(min-content, 0.88fr) minmax(0, 1.2fr)",
            }}
          >
            <div
              className="relative flex flex-col"
              style={{ gap: pt(10), paddingRight: pt(10) }}
            >
              <span
                className="pointer-events-none absolute right-0 top-[6%] bottom-[6%] w-px bg-border"
                aria-hidden
              />
              <SpecFact
                label="Fuel type"
                value={fuelValue || "Not available"}
                icon={
                  <Fuel
                    className="shrink-0 text-navy/75"
                    style={{ width: pt(11), height: pt(11) }}
                    strokeWidth={2}
                    aria-hidden
                  />
                }
              />
              <SpecFact
                label="First registered"
                value={firstRegisteredValue}
                noTruncate
                icon={
                  <Calendar
                    className="shrink-0 text-navy/75"
                    style={{ width: pt(11), height: pt(11) }}
                    strokeWidth={2}
                    aria-hidden
                  />
                }
              />
            </div>
            <div className="flex min-w-0 flex-col" style={{ gap: pt(10) }}>
              <SpecFact
                label="Transmission"
                value={transmissionValue || "Not available"}
                icon={
                  <Settings2
                    className="shrink-0 text-navy/75"
                    style={{ width: pt(11), height: pt(11) }}
                    strokeWidth={2}
                    aria-hidden
                  />
                }
              />
              <SpecFact
                label="Colour"
                value={colourValue || "Not available"}
                icon={
                  <span
                    className="shrink-0 rounded-full border border-slate-400/60"
                    style={{
                      width: pt(10),
                      height: pt(10),
                      ...vehicleColourSwatchStyle(colourValue),
                    }}
                    aria-hidden
                  />
                }
              />
            </div>
          </div>
        </div>

      </div>

      <div
        className={`relative z-20 flex items-center rounded-[6px] border ${
          summaryState.tone === "attention"
            ? "border-[#f5d9a8] bg-warning-bg"
            : summaryState.tone === "info"
              ? "border-[#c5d4e8] bg-[#eef3f9]"
              : "border-success/25 bg-success-bg"
        }`}
          style={{
            marginTop: pt(-26),
            minHeight: pt(40),
            gap: pt(10),
            paddingInline: pt(16),
            paddingBlock: pt(5),
          }}
        >
        <ReportIcon name={summaryState.icon} sizePt={22} />
        <div className="min-w-0">
          <p
            className={`font-bold leading-tight ${
              summaryState.tone === "positive" ? "text-success" : "text-navy"
            }`}
            style={{ fontSize: pt(13) }}
          >
            Summary: {summaryState.title}
          </p>
          <p className="text-muted" style={{ marginTop: pt(3), fontSize: pt(8.3) }}>
            {summaryState.detail}
          </p>
        </div>
      </div>

      <SectionCard title="Key facts" marginTopPt={10}>
        <div className="grid grid-cols-2">
          {facts.map((fact, index) => {
            const row = Math.floor(index / 2);
            const col = index % 2;
            return (
              <div
                key={fact.label}
                className={`flex items-center ${
                  col === 0 ? "border-r border-border" : ""
                } ${row > 0 ? "border-t border-border" : ""}`}
                style={{
                  minHeight: pt(26),
                  gap: pt(8),
                  paddingInline: pt(11),
                }}
              >
                <ReportIcon name={fact.icon} sizePt={14} />
                <span
                  className="min-w-0 flex-1 truncate text-muted"
                  style={{ fontSize: pt(8.6) }}
                >
                  {fact.label}
                </span>
                <span
                  className={`shrink-0 text-right font-bold ${statusColor(fact.value)}`}
                  style={{ fontSize: pt(9.2) }}
                >
                  {fact.value}
                </span>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="What we checked">
        <div className="grid grid-cols-2">
          {checks.map((item, index) => {
            const row = Math.floor(index / 2);
            const col = index % 2;
            return (
              <div
                key={item.title}
                className={`flex items-center ${
                  col === 0 ? "border-r border-border" : ""
                } ${row > 0 ? "border-t border-border" : ""}`}
                style={{
                  minHeight: pt(34),
                  gap: pt(8),
                  paddingInline: pt(14),
                }}
              >
                <ReportIcon name="check" sizePt={13} />
                <div className="min-w-0">
                  <p
                    className="font-bold leading-tight text-navy"
                    style={{ fontSize: pt(9) }}
                  >
                    {item.title}
                  </p>
                  <p
                    className="leading-snug text-muted"
                    style={{ marginTop: pt(2), fontSize: pt(7.5) }}
                  >
                    {item.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="More available in Full Report"
        tone="amber"
        headerExtra={
          fullReportEligible ? (
            <>
              <span
                className="shrink-0 font-bold uppercase tracking-[0.06em] text-warning"
                style={{ fontSize: pt(6.5) }}
              >
                Coming soon
              </span>
              <span className="shrink-0 font-bold text-navy" style={{ fontSize: pt(13) }}>
                {FULL_REPORT_PRICE}
              </span>
            </>
          ) : (
            <span
              className="shrink-0 font-bold uppercase tracking-[0.06em] text-muted"
              style={{ fontSize: pt(6.5) }}
            >
              Not available
            </span>
          )
        }
      >
        <div className="grid grid-cols-2">
          {lockedItems.map((item, index) => {
            const row = Math.floor(index / 2);
            const col = index % 2;
            const cellClass = `flex items-center ${
              col === 0 ? "border-r border-[#f0d9a0]/70" : ""
            } ${row > 0 ? "border-t border-[#f0d9a0]/70" : ""}`;
            const cellStyle = {
              minHeight: pt(29),
              gap: pt(8),
              paddingInline: pt(14),
            };
            const content = (
              <>
                <ReportIcon name={item.icon} sizePt={13} />
                <div className="min-w-0">
                  <p
                    className="font-bold leading-tight text-navy"
                    style={{ fontSize: pt(8.5) }}
                  >
                    {item.title}
                  </p>
                  <p
                    className="leading-snug text-muted"
                    style={{ marginTop: pt(2), fontSize: pt(6.9) }}
                  >
                    {item.detail}
                  </p>
                </div>
              </>
            );
            if (!fullReportEligible) {
              return (
                <div key={item.title} className={`${cellClass} opacity-70`} style={cellStyle}>
                  {content}
                </div>
              );
            }
            return (
              <Link
                key={item.title}
                href={upgradeHref}
                className={`${cellClass} transition hover:bg-white/45`}
                style={cellStyle}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </SectionCard>

      <div className="flex flex-col items-center" style={{ marginTop: pt(16) }}>
        <UnlockFullReportButton
          registration={summary.registration}
          reportId={reportId}
          isExample={Boolean(summary.isDemo)}
          mobileLarge={!isPreview}
          eligible={fullReportEligible}
        />
        {isPreview && fullReportEligible ? <CheckoutDataNote /> : null}
        {!fullReportEligible ? (
          <p
            className="max-w-full text-center leading-snug text-muted"
            style={{ marginTop: pt(6), fontSize: pt(6.5) }}
          >
            {FULL_REPORT_UNAVAILABLE_REASON}
          </p>
        ) : null}
      </div>

      {!isPreview ? (
        <>
          <h3
            className="font-bold text-navy"
            style={{ marginTop: pt(28), fontSize: pt(17.5) }}
          >
            MOT History & Vehicle Details
          </h3>

          <SectionCard title="MOT history">
            <div
              className="grid grid-cols-[1.15fr_0.7fr_0.9fr_1.6fr] border-b border-border bg-[#ecf0f5]"
              style={{ minHeight: pt(22) }}
            >
              {["DATE", "RESULT", "MILEAGE", "NOTES"].map((label) => (
                <div
                  key={label}
                  className="flex items-center border-r border-border px-3 last:border-r-0"
                  style={{ fontSize: pt(8) }}
                >
                  <span className="font-bold text-muted">{label}</span>
                </div>
              ))}
            </div>
            {motSlice.shown.length === 0 ? (
              <p
                className="px-3 py-3 text-muted"
                style={{ fontSize: pt(9) }}
              >
                MOT history is not available from the connected source.
              </p>
            ) : (
              motSlice.shown.map((test, index) => (
                <div
                  key={`${test.completedDate}-${test.motTestNumber ?? index}`}
                  className={`grid grid-cols-[1.15fr_0.7fr_0.9fr_1.6fr] ${
                    index > 0 ? "border-t border-border" : ""
                  }`}
                  style={{ minHeight: pt(24) }}
                >
                  <div
                    className="flex items-center border-r border-border px-3"
                    style={{ fontSize: pt(9.4) }}
                  >
                    {formatPdfDate(test.completedDate)}
                  </div>
                  <div
                    className={`flex items-center border-r border-border px-3 font-bold ${motResultColor(test.testResult)}`}
                    style={{ fontSize: pt(9.4) }}
                  >
                    {test.testResult}
                  </div>
                  <div
                    className="flex items-center border-r border-border px-3 font-bold text-navy"
                    style={{ fontSize: pt(9.4) }}
                  >
                    {test.odometerValue != null
                      ? `${test.odometerValue.toLocaleString("en-GB")} mi`
                      : "Not available"}
                  </div>
                  <div
                    className="flex items-center px-3 text-muted"
                    style={{ fontSize: pt(9.1) }}
                  >
                    {test.defects.length > 0
                      ? `${test.defects.length} advisory / defect item${test.defects.length === 1 ? "" : "s"}`
                      : "No advisories recorded"}
                  </div>
                </div>
              ))
            )}
            {motSlice.note ? (
              <p
                className="border-t border-border px-3 py-2 text-muted"
                style={{ fontSize: pt(7.5) }}
              >
                {motSlice.note}
              </p>
            ) : null}
          </SectionCard>

          <div
            className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2"
            style={{ marginTop: pt(12), gap: pt(12) }}
          >
            <SectionCard title="Mileage history" marginTopPt={0}>
              <div
                className="grid grid-cols-2 border-b border-border bg-[#ecf0f5]"
                style={{ minHeight: pt(22) }}
              >
                <div
                  className="flex items-center border-r border-border px-3 font-bold text-muted"
                  style={{ fontSize: pt(8) }}
                >
                  DATE
                </div>
                <div
                  className="flex items-center px-3 font-bold text-muted"
                  style={{ fontSize: pt(8) }}
                >
                  MILEAGE
                </div>
              </div>
              {mileageSlice.shown.length === 0 ? (
                <p className="px-3 py-3 text-muted" style={{ fontSize: pt(9.4) }}>
                  Mileage history is not available.
                </p>
              ) : (
                mileageSlice.shown.map((point, index) => (
                  <div
                    key={`${point.date}-${point.mileage}`}
                    className={`grid grid-cols-2 ${
                      index > 0 ? "border-t border-border" : ""
                    }`}
                    style={{ minHeight: pt(24) }}
                  >
                    <div
                      className="flex items-center border-r border-border px-3"
                      style={{ fontSize: pt(9.4) }}
                    >
                      {formatPdfDate(point.date)}
                    </div>
                    <div
                      className="flex items-center px-3 font-bold text-navy"
                      style={{ fontSize: pt(9.4) }}
                    >
                      {point.mileage.toLocaleString("en-GB")} mi
                    </div>
                  </div>
                ))
              )}
              {mileageSlice.note ? (
                <p
                  className="border-t border-border px-3 py-2 text-muted"
                  style={{ fontSize: pt(7.5) }}
                >
                  {mileageSlice.note}
                </p>
              ) : null}
            </SectionCard>

            <SectionCard
              title="Advisories / Notes"
              tone="amber"
              marginTopPt={0}
              headerExtra={<ReportIcon name="warning" sizePt={14} />}
            >
              <div style={{ paddingBottom: pt(4) }}>
                <p
                  className="font-bold uppercase tracking-[0.04em] text-muted"
                  style={{
                    fontSize: pt(7),
                    paddingInline: pt(10),
                    paddingTop: pt(6),
                    paddingBottom: pt(2),
                  }}
                >
                  MOT history
                </p>
                {reportNotes.motEmpty ? (
                  <p
                    className="leading-snug text-muted"
                    style={{
                      fontSize: pt(7.4),
                      paddingInline: pt(10),
                      paddingBottom: pt(3),
                    }}
                  >
                    {reportNotes.motEmpty}
                  </p>
                ) : (
                  reportNotes.motGroups.map((group, groupIndex) => (
                    <div
                      key={`${group.dateLabel ?? "mot"}-${groupIndex}`}
                      style={{ breakInside: "avoid" }}
                    >
                      {group.dateLabel ? (
                        <p
                          className="font-bold leading-none text-navy"
                          style={{
                            fontSize: pt(8),
                            paddingInline: pt(10),
                            paddingTop: pt(3),
                            paddingBottom: pt(1),
                          }}
                        >
                          {group.dateLabel}
                        </p>
                      ) : null}
                      {group.items.map((item, index) => (
                        <div
                          key={`${item.badge}-${item.text}-${index}`}
                          className="flex items-start"
                          style={{
                            gap: pt(5),
                            paddingInline: pt(10),
                            paddingTop: pt(1),
                            paddingBottom: pt(2),
                          }}
                        >
                          <span
                            className={`shrink-0 rounded-[2px] font-bold leading-none ${noteBadgeClass(item.badge)}`}
                            style={{
                              fontSize: pt(6.2),
                              paddingInline: pt(3),
                              paddingBlock: pt(2),
                            }}
                          >
                            {item.badge}
                          </span>
                          <p
                            className="min-w-0 leading-snug text-muted"
                            style={{ fontSize: pt(7.4) }}
                          >
                            {item.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  ))
                )}
                {reportNotes.motHiddenNote ? (
                  <p
                    className="text-muted"
                    style={{
                      fontSize: pt(7.2),
                      paddingInline: pt(10),
                      paddingBottom: pt(3),
                    }}
                  >
                    {reportNotes.motHiddenNote}
                  </p>
                ) : null}
                {reportNotes.otherNotes.length > 0 ? (
                  <div className="border-t border-[#f0d9a0]/70">
                    <p
                      className="font-bold uppercase tracking-[0.04em] text-muted"
                      style={{
                        fontSize: pt(7),
                        paddingInline: pt(10),
                        paddingTop: pt(6),
                        paddingBottom: pt(2),
                      }}
                    >
                      Other vehicle notes
                    </p>
                    {reportNotes.otherNotes.map((item, index) => (
                      <div
                        key={`${item.badge}-${index}`}
                        className="flex items-start"
                        style={{
                          gap: pt(5),
                          paddingInline: pt(10),
                          paddingTop: pt(1),
                          paddingBottom: pt(2),
                        }}
                      >
                        <span
                          className={`shrink-0 rounded-[2px] font-bold leading-none ${noteBadgeClass(item.badge)}`}
                          style={{
                            fontSize: pt(6.2),
                            paddingInline: pt(3),
                            paddingBlock: pt(2),
                          }}
                        >
                          {item.badge}
                        </span>
                        <p
                          className="min-w-0 leading-snug text-muted"
                          style={{ fontSize: pt(7.4) }}
                        >
                          {item.text}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </SectionCard>
          </div>

          <SectionCard title="Vehicle specification">
            {variant ? (
              <div
                className="flex items-baseline justify-between gap-3 border-b border-border"
                style={{ minHeight: pt(24), paddingInline: pt(12), paddingBlock: pt(5) }}
              >
                <span
                  className="shrink-0 whitespace-nowrap text-muted"
                  style={{ fontSize: pt(8.4) }}
                >
                  Variant / derivative
                </span>
                <span
                  className="min-w-0 flex-1 text-left font-bold text-navy [overflow-wrap:anywhere]"
                  style={{ fontSize: pt(8.8) }}
                >
                  {variant}
                </span>
              </div>
            ) : null}
            <div className="grid grid-cols-2">
              {specifications.slice(0, FREE_SPEC_LIMIT).map(([label, value], index) => {
                const row = Math.floor(index / 2);
                const col = index % 2;
                return (
                  <div
                    key={label}
                    className={`flex items-center justify-between gap-3 ${
                      col === 0 ? "border-r border-border" : ""
                    } ${row > 0 ? "border-t border-border" : ""}`}
                    style={{
                      minHeight: pt(24),
                      paddingInline: pt(12),
                    }}
                  >
                    <span className="text-muted" style={{ fontSize: pt(8.4) }}>
                      {label}
                    </span>
                    <span
                      className="truncate font-bold text-navy"
                      style={{ fontSize: pt(8.8) }}
                    >
                      {value}
                    </span>
                  </div>
                );
              })}
            </div>
          </SectionCard>
          <p
            className="leading-snug text-muted"
            style={{ marginTop: pt(6), paddingInline: pt(2), fontSize: pt(7.5) }}
          >
            {DATA_AVAILABILITY_NOTE}
          </p>

          <div className="flex flex-col items-center" style={{ marginTop: pt(18) }}>
            <UnlockFullReportButton
              registration={summary.registration}
              reportId={reportId}
              isExample={Boolean(summary.isDemo)}
              mobileLarge
              eligible={fullReportEligible}
            />
            {!fullReportEligible ? (
              <p
                className="max-w-full text-center leading-snug text-muted"
                style={{ marginTop: pt(6), fontSize: pt(6.5) }}
              >
                {FULL_REPORT_UNAVAILABLE_REASON}
              </p>
            ) : null}
          </div>
        </>
      ) : null}

      <footer
        className="flex items-end justify-between gap-3 border-t border-border text-muted"
        style={{
          marginTop: pt(18),
          paddingTop: pt(10),
          fontSize: pt(6.5),
        }}
      >
        <div>
          <p
            className="font-extrabold leading-none text-navy"
            style={{ fontSize: pt(10) }}
          >
            Auto<span className="text-blue">Viewer</span>
          </p>
          <p style={{ marginTop: pt(4) }}>
            Vehicle history checks you can trust.
          </p>
        </div>
        <p className="text-center">
          Summary report only. Data availability varies by vehicle. Confirm
          important details before buying.
        </p>
        {isPreview ? <p className="shrink-0">Page 1 of 2</p> : <span />}
      </footer>
    </article>
  );

  if (isPreview) {
    return (
      <div
        className="relative w-full overflow-hidden rounded-[12px] border border-border bg-white shadow-[0_12px_35px_rgba(1,32,70,0.12)]"
        style={{ aspectRatio: "595 / 606" }}
      >
        <div
          className="absolute inset-x-0 top-0 w-full [container-type:inline-size]"
          style={{ aspectRatio: "595 / 842" }}
        >
          {reportBody}
        </div>
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[32%] bg-gradient-to-b from-transparent from-0% to-[#F9FBFE] to-100% md:to-surface-soft"
          aria-hidden
        />
        <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center px-4 sm:bottom-5">
          <Link
            href="/example-report"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[9px] bg-navy px-5 text-[15px] font-semibold !text-white shadow-sm transition hover:bg-navy-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2 sm:min-h-[52px] sm:px-6 sm:text-[16px]"
          >
            <span className="sm:hidden">Full example report</span>
            <span className="hidden sm:inline">See full free example report</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-[12px] border border-border bg-white shadow-[0_12px_35px_rgba(1,32,70,0.12)] [container-type:inline-size]">
      {reportBody}
    </div>
  );
}
