import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import {
  DIGITAL_SUPPLY_CONSENT_FIELD,
  DIGITAL_SUPPLY_CONSENT_STATEMENT,
  DIGITAL_SUPPLY_CONSENT_VALUE,
  FULL_REPORT_CHECKOUT_PATH,
  FULL_REPORT_PRICE,
  PROMO_DATA_AVAILABILITY_NOTE,
  isFullReportEligible,
  parseCheckoutSource,
  sanitizeReportId,
} from "@/lib/full-report";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  formatRegistrationDisplay,
  isValidRegistrationFormat,
  normalizeRegistration,
  registrationToSlug,
} from "@/lib/vehicle/registration";
import { resolveRegistrationVehicleCategory } from "@/lib/vehicle/vehicle-resolution";
import { FULL_REPORT_UNAVAILABLE_REASON } from "@/lib/vehicle/vehicle-category";

export const metadata: Metadata = buildPageMetadata({
  title: "Confirm Full Report purchase",
  description:
    "Request immediate digital supply of an AutoViewer Full Report before payment.",
  path: "/full-report/checkout",
  noIndex: true,
});

type PageProps = {
  searchParams: Promise<{
    source?: string | string[];
    registration?: string | string[];
    reportId?: string | string[];
  }>;
};

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function FullReportCheckoutPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const source = parseCheckoutSource(firstValue(params.source));
  const normalized = normalizeRegistration(firstValue(params.registration));
  const registration = isValidRegistrationFormat(normalized) ? normalized : null;
  const reportId = sanitizeReportId(firstValue(params.reportId));
  const eligible = !registration || isFullReportEligible(resolveRegistrationVehicleCategory(registration));
  const ready = source !== null && (source !== "vehicle" || registration !== null) && eligible;

  return (
    <main className="bg-surface-soft py-8 md:py-12">
      <Container className="max-w-xl">
        <div className="rounded-[12px] border border-border bg-white p-5 md:p-6">
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-blue">
            Full Report
          </p>
          <h1 className="mt-1 text-[26px] font-bold leading-tight text-navy">
            Confirm before payment
          </h1>
          <p className="mt-3 text-[28px] font-extrabold leading-none text-navy">
            {FULL_REPORT_PRICE}
          </p>
          {registration ? (
            <p className="mt-3 inline-flex rounded-[7px] bg-[#FACC35] px-3 py-1 text-[16px] font-extrabold tracking-[0.06em] text-black">
              {formatRegistrationDisplay(registration)}
            </p>
          ) : null}
          <p className="mt-3 text-[14px] leading-relaxed text-[#3b4a63]">
            One-off digital report. Not a subscription. {PROMO_DATA_AVAILABILITY_NOTE}
          </p>
          {ready && source ? (
            <>
              <p className="mt-3 text-[14px] leading-relaxed text-[#3b4a63]">
                This report is digital content. If you continue, you ask AutoViewer
                to supply it immediately after payment. When supply starts, the
                14-day right to cancel this purchase ends.
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-[#3b4a63]">
                Your statutory rights still apply. If the report is not supplied,
                you are charged twice, or the digital content is faulty, contact
                us and we will refund or otherwise put that right where the law
                requires it.
              </p>
              <form action={FULL_REPORT_CHECKOUT_PATH} method="post" className="mt-4">
                <input type="hidden" name="source" value={source} />
                {registration ? (
                  <input type="hidden" name="registration" value={registration} />
                ) : null}
                {reportId ? <input type="hidden" name="reportId" value={reportId} /> : null}
                <label className="flex items-start gap-3 text-[14px] leading-snug text-navy">
                  <input
                    type="checkbox"
                    name={DIGITAL_SUPPLY_CONSENT_FIELD}
                    value={DIGITAL_SUPPLY_CONSENT_VALUE}
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#1769e0]"
                  />
                  <span>{DIGITAL_SUPPLY_CONSENT_STATEMENT}</span>
                </label>
                <button
                  type="submit"
                  className="mt-4 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[10px] bg-blue px-4 text-[16px] font-bold text-white shadow-[0_6px_16px_rgba(23,105,224,0.28)] transition hover:bg-blue-hover"
                >
                  Continue to payment
                </button>
              </form>
            </>
          ) : (
            <p className="mt-3 text-[14px] leading-relaxed text-[#3b4a63]">
              {eligible
                ? "This checkout link is not valid. No payment was taken."
                : FULL_REPORT_UNAVAILABLE_REASON}
            </p>
          )}
          <Link
            href={registration ? `/vehicle/${registrationToSlug(registration)}` : "/check-a-vehicle"}
            className="mt-4 inline-flex text-[14px] font-semibold text-blue hover:text-blue-hover"
          >
            Back
          </Link>
        </div>
      </Container>
    </main>
  );
}
