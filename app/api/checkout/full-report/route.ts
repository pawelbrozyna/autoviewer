import { NextResponse } from "next/server";
import {
  fullReportConsentPath,
  hasDigitalSupplyConsent,
  isFullReportEligible,
  parseCheckoutSource,
  sanitizeReportId,
} from "@/lib/full-report";
import { createFullReportCheckoutSession } from "@/lib/server/stripe";
import {
  isValidRegistrationFormat,
  normalizeRegistration,
  registrationToSlug,
} from "@/lib/vehicle/registration";
import { resolveRegistrationVehicleCategory } from "@/lib/vehicle/vehicle-resolution";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectTo(request: Request, path: string) {
  return NextResponse.redirect(new URL(path, request.url), 303);
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return redirectTo(request, "/full-report?checkout=error");
  }

  const source = parseCheckoutSource(form.get("source")) ?? "vehicle";
  const registrationRaw = form.get("registration");
  const normalized = normalizeRegistration(
    typeof registrationRaw === "string" ? registrationRaw : "",
  );
  const isGeneric = source === "example" || source === "home";
  const registration =
    !isGeneric && isValidRegistrationFormat(normalized) ? normalized : null;

  if (source === "vehicle" && !registration) {
    return redirectTo(request, "/full-report?checkout=error");
  }

  if (
    registration &&
    !isFullReportEligible(resolveRegistrationVehicleCategory(registration))
  ) {
    return redirectTo(
      request,
      `/vehicle/${registrationToSlug(registration)}`,
    );
  }

  const reportId = isGeneric ? null : sanitizeReportId(form.get("reportId"));
  const errorPath =
    source === "home"
      ? "/?checkout=error"
      : source === "example"
      ? "/example-report?checkout=error"
      : registration
        ? `/full-report?registration=${encodeURIComponent(registration)}&checkout=error`
        : "/full-report?checkout=error";

  if (!hasDigitalSupplyConsent(form.get("digitalSupplyConsent"))) {
    return redirectTo(
      request,
      fullReportConsentPath({ source, registration, reportId }),
    );
  }

  try {
    const checkoutUrl = await createFullReportCheckoutSession({
      source,
      registration,
      reportId,
      origin: new URL(request.url).origin,
      consentAcceptedAt: new Date(),
    });
    return NextResponse.redirect(checkoutUrl, 303);
  } catch (error) {
    console.error("[stripe] checkout session creation failed", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return redirectTo(request, errorPath);
  }
}
