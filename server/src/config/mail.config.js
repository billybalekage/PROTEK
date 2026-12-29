"use strict";

const driver = (process.env.MAIL_DRIVER || "").trim().toLowerCase();
const logoUrl = process.env.MAIL_LOGO_URL || null;
const smtpHostValue = process.env.MAIL_HOST || process.env.SMTP_HOST;
const smtpPortValue = process.env.MAIL_PORT || process.env.SMTP_PORT;
const smtpSecureValue =
  process.env.MAIL_SECURE !== undefined
    ? process.env.MAIL_SECURE
    : process.env.SMTP_SECURE;
const smtpUserValue = process.env.MAIL_USER || process.env.SMTP_USER;
const smtpPassValue = process.env.MAIL_PASS || process.env.SMTP_SECRET;
const fromValue = process.env.MAIL_FROM;

if (!driver) {
  throw new Error("MAIL_DRIVER est requis et doit être smtp ou console.");
}
if (!["smtp", "console"].includes(driver)) {
  throw new Error(`MAIL_DRIVER inconnu : ${driver}`);
}

// Preparation pour la production
if (driver === "console" && process.env.NODE_ENV === "production") {
  throw new Error('Le driver mail "console" est interdit en production.');
}
if (logoUrl && (!logoUrl.startsWith("https://") || !/\.png(?:[?#]|$)/i.test(logoUrl))) {
  throw new Error("MAIL_LOGO_URL doit être une URL HTTPS vers une image PNG.");
}

const from = fromValue?.trim() || undefined;
const smtpHost = smtpHostValue?.trim() || undefined;
const smtpUser = smtpUserValue?.trim() || undefined;
const smtpPass =
  typeof smtpPassValue === "string"
    ? smtpPassValue.replace(/\s+/g, "")
    : undefined;

let smtpPort = Number.parseInt(smtpPortValue, 10) || 587;
let smtpSecure = String(
  process.env.MAIL_SECURE || process.env.SMTP_SECURE || "false",
)
  .trim()
  .toLowerCase() === "true";

if (driver === "smtp") {
  if (!from) {
    throw new Error("MAIL_FROM est requis avec MAIL_DRIVER=smtp.");
  }
  const displayAddress = from.match(/^[^<>]+<([^<>]+)>$/);
  const emailAddress = displayAddress ? displayAddress[1].trim() : from;
  if (
    !/^[^\s<>@]+@[^\s<>@.]+(?:\.[^\s<>@.]+)+$/.test(emailAddress) ||
    (!displayAddress && /[<>]/.test(from))
  ) {
    throw new Error(
      'MAIL_FROM doit être une adresse e-mail valide ou au format "Nom <user@domain.tld>".',
    );
  }
  if (!smtpHost) {
    throw new Error(
      "MAIL_HOST (ou SMTP_HOST) est requis avec MAIL_DRIVER=smtp.",
    );
  }
  if (
    typeof smtpPortValue !== "string" ||
    !/^\d+$/.test(smtpPortValue.trim())
  ) {
    throw new Error(
      "MAIL_PORT (ou SMTP_PORT) doit être un nombre entier entre 1 et 65535.",
    );
  }
  smtpPort = Number.parseInt(smtpPortValue.trim(), 10);
  if (smtpPort < 1 || smtpPort > 65535) {
    throw new Error(
      "MAIL_PORT (ou SMTP_PORT) doit être un nombre entier entre 1 et 65535.",
    );
  }
  const secureValue =
    smtpSecureValue === undefined ? "false" : smtpSecureValue.trim().toLowerCase();
  if (!["true", "false"].includes(secureValue)) {
    throw new Error(
      "MAIL_SECURE (ou SMTP_SECURE) doit être true ou false.",
    );
  }
  smtpSecure = secureValue === "true";
  if (!smtpUser) {
    throw new Error(
      "MAIL_USER (ou SMTP_USER) est requis avec MAIL_DRIVER=smtp.",
    );
  }
  if (!smtpPass) {
    throw new Error(
      "MAIL_PASS (ou SMTP_SECRET) est requis avec MAIL_DRIVER=smtp.",
    );
  }
}

module.exports = Object.freeze({
  driver,
  from,
  smtp: Object.freeze({
    host: smtpHost,
    port: Number.parseInt(smtpPort, 10) || 587,
    secure: smtpSecure,
    user: smtpUser,
    pass: smtpPass,
  }),
  brand: Object.freeze({
    name: "PROTEK",
    appUrl: process.env.APP_URL || "https://app.protek.com",
    supportEmail: process.env.SUPPORT_EMAIL || "",
    logoUrl,
    colors: Object.freeze({
      primary: "#0E0E10",
      primaryText: "#F2F2F5",
      background: "#F2F2F5",
      card: "#F2F2F5",
      text: "#0E0E10",
      muted: "#63636E",
    }),
  }),
}); 
