import type { SendMailOptions } from "nodemailer";
import {
  DIGITAL_SUPPLY_CONSENT_STATEMENT,
  FULL_REPORT_PRICE,
} from "@/lib/full-report";
import type { MailConfig } from "@/lib/server/mail";
import { absoluteUrl } from "@/lib/seo/metadata";
import { formatRegistrationDisplay } from "@/lib/vehicle/registration";

const NAVY = "#071a3d";
const BLUE = "#1769e0";
const TEXT = "#0b1b33";
const MUTED = "#64748b";
const BORDER = "#dfe5ee";
const OUTER_BG = "#f3f5f8";
const CARD_BG =
  "background-color:#ffffff;background-image:linear-gradient(#ffffff,#ffffff);";
const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatConsentTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

export function buildPurchaseConfirmationMessage(
  config: MailConfig,
  input: {
    recipient: string;
    registration: string | null;
    consentAcceptedAt: string;
    paymentReference: string;
  },
): SendMailOptions {
  const registration = input.registration
    ? formatRegistrationDisplay(input.registration)
    : null;
  const when = formatConsentTimestamp(input.consentAcceptedAt);
  const subject = registration
    ? `Your AutoViewer Full Report payment - ${registration}`
    : "Your AutoViewer Full Report payment";
  const rights =
    "This does not affect your statutory rights. If the report is not supplied, you are charged twice, or the digital content is faulty, contact support@autoviewer.co.uk and we will refund or otherwise put that right where the law requires it.";
  const text = [
    "Your AutoViewer payment is confirmed",
    "",
    `Full Report: ${FULL_REPORT_PRICE}`,
    registration ? `Registration: ${registration}` : null,
    `Payment reference: ${input.paymentReference}`,
    "",
    "You requested immediate supply of this digital report.",
    DIGITAL_SUPPLY_CONSENT_STATEMENT,
    `Consent recorded: ${when}`,
    "",
    rights,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const safeRegistration = registration ? escapeHtml(registration) : "";
  const safeWhen = escapeHtml(when);
  const safeReference = escapeHtml(input.paymentReference);
  const safeStatement = escapeHtml(DIGITAL_SUPPLY_CONSENT_STATEMENT);
  const logoUrl = escapeHtml(absoluteUrl("/email-logo.png"));
  const registrationRow = registration
    ? `<p style="margin:8px 0 0;font-family:${FONT};font-size:16px;line-height:22px;font-weight:700;color:${TEXT};">${safeRegistration}</p>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:${OUTER_BG};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${OUTER_BG};">
<tr>
<td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;${CARD_BG}border:1px solid ${BORDER};border-radius:12px;">
<tr>
<td align="center" style="padding:17px 24px 0;${CARD_BG}">
<img src="${logoUrl}" width="200" height="44" alt="AutoViewer" style="display:block;margin:0 auto;border:0;width:200px;height:44px;">
</td>
</tr>
<tr>
<td style="padding:16px 24px 0;${CARD_BG}">
<h1 style="margin:0;font-family:${FONT};font-size:22px;line-height:28px;color:${NAVY};">Your payment is confirmed</h1>
<p style="margin:8px 0 0;font-family:${FONT};font-size:15px;line-height:22px;color:${TEXT};">Full Report: ${FULL_REPORT_PRICE}</p>
${registrationRow}
<p style="margin:8px 0 0;font-family:${FONT};font-size:13px;line-height:20px;color:${MUTED};">Payment reference: ${safeReference}</p>
</td>
</tr>
<tr>
<td style="padding:16px 24px 0;${CARD_BG}">
<p style="margin:0;font-family:${FONT};font-size:14px;line-height:22px;color:${TEXT};">You requested immediate supply of this digital report.</p>
<p style="margin:8px 0 0;font-family:${FONT};font-size:14px;line-height:22px;color:${TEXT};">${safeStatement}</p>
<p style="margin:8px 0 0;font-family:${FONT};font-size:13px;line-height:20px;color:${MUTED};">Consent recorded: ${safeWhen}</p>
</td>
</tr>
<tr>
<td style="padding:16px 24px 22px;${CARD_BG}">
<p style="margin:0;font-family:${FONT};font-size:13px;line-height:20px;color:${MUTED};">${escapeHtml(rights)}</p>
<p style="margin:10px 0 0;font-family:${FONT};font-size:13px;line-height:20px;"><a href="mailto:support@autoviewer.co.uk" style="color:${BLUE};">support@autoviewer.co.uk</a></p>
</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>`;

  return {
    from: config.reportsFrom,
    to: input.recipient,
    replyTo: config.replyTo,
    subject,
    text,
    html,
  };
}
