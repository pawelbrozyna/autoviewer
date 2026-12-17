import assert from "node:assert/strict";
import {
  DIGITAL_SUPPLY_CONSENT_STATEMENT,
  DIGITAL_SUPPLY_CONSENT_VERSION,
  FULL_REPORT_PRICE,
  hasDigitalSupplyConsent,
} from "@/lib/full-report";
import { buildPurchaseConfirmationMessage } from "@/lib/mail/purchase-confirmation";
import { getMailConfig } from "@/lib/server/mail";

async function run() {
  Object.assign(process.env, {
    SMTP_HOST: "smtp.hostinger.com",
    SMTP_PORT: "465",
    SMTP_SECURE: "true",
    SMTP_USER: "support@autoviewer.co.uk",
    SMTP_PASSWORD: "test-secret-not-for-delivery",
    MAIL_REPORTS_FROM: "AutoViewer Reports <reports@autoviewer.co.uk>",
    MAIL_SUPPORT_FROM: "AutoViewer Support <support@autoviewer.co.uk>",
    MAIL_REPLY_TO: "support@autoviewer.co.uk",
  });

  assert.equal(hasDigitalSupplyConsent("accepted"), true);
  assert.equal(hasDigitalSupplyConsent("yes"), false);
  assert.equal(hasDigitalSupplyConsent(null), false);
  assert.ok(DIGITAL_SUPPLY_CONSENT_STATEMENT.length <= 500);
  assert.ok(DIGITAL_SUPPLY_CONSENT_VERSION.length <= 500);
  assert.doesNotMatch(DIGITAL_SUPPLY_CONSENT_STATEMENT, /no refund/i);

  const message = buildPurchaseConfirmationMessage(getMailConfig(), {
    recipient: "buyer@example.com",
    registration: "AB12CDE",
    consentAcceptedAt: "2026-12-17T13:02:00.000Z",
    paymentReference: "cs_test_123",
  });

  const text = String(message.text);
  const html = String(message.html);
  assert.equal(message.to, "buyer@example.com");
  assert.match(text, /Full Report: £7\.99/);
  assert.equal(FULL_REPORT_PRICE, "£7.99");
  assert.match(text, /AB12 CDE/);
  assert.match(text, /cs_test_123/);
  assert.match(text, new RegExp(DIGITAL_SUPPLY_CONSENT_STATEMENT));
  assert.match(text, /Consent recorded:/);
  assert.match(text, /statutory rights/);
  assert.doesNotMatch(text, /no refund/i);
  assert.match(html, /statutory rights/);
  assert.match(html, /cs_test_123/);
  assert.doesNotMatch(html, /no refund/i);
  assert.doesNotMatch(text, /test-secret-not-for-delivery/);

  console.log("Purchase confirmation tests passed.");
}

void run();
