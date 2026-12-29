"use strict";

require("../config/env"); // charge server/.env
const mailer = require("../shared/infra/mailer");
const { driver, from } = require("../config/mail.config");

const to = process.argv[2];

(async () => {
  if (!to) throw new Error("Usage : node src/scripts/test-mail.js destinataire@exemple.com");
  console.log({ driver, from, to });
  await mailer.send({ to, subject: "Test PROTEK", text: "Test", html: "<p>Test</p>" });
  console.log("Envoi terminé.");
  process.exit(0);
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});