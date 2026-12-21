"use strict";

const driver =
  process.env.MAIL_DRIVER ||
  (process.env.NODE_ENV === "production" ? "smtp" : "console");
const logoUrl = process.env.MAIL_LOGO_URL || null;
const smtpHost = process.env.MAIL_HOST || process.env.SMTP_HOST;
const smtpPort =
  process.env.MAIL_PORT || process.env.SMTP_PORT || "587";
const smtpSecure =
  process.env.MAIL_SECURE || process.env.SMTP_SECURE || "false";
const smtpUser = process.env.MAIL_USER || process.env.SMTP_USER;
const smtpPass = process.env.MAIL_PASS || process.env.SMTP_SECRET;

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

module.exports = Object.freeze({
  driver,
  from: process.env.MAIL_FROM || "PROTEK <no-reply@protek.com>",
  smtp: Object.freeze({
    host: smtpHost,
    port: Number.parseInt(smtpPort, 10) || 587,
    secure: smtpSecure.toLowerCase() === "true",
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
