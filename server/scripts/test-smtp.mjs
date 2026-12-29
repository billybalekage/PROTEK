// Depuis le dossier server : node scripts/test-smtp.mjs
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config({
  path: resolve(dirname(fileURLToPath(import.meta.url)), "../.env"),
});

const requiredVariables = [
  "APP_SMTP_GOOGLE",
  "APP_SMTP_PORT_GOOGLE",
  "APP_SMTP_SECURITY_GOOGEL",
  "APP_SMTP_USERNAME",
  "APP_PASSWORD_GOOGLE",
  "APP_SMTP_FROM_EMAIL_ADRESS",
  "APP_SMTP_TO_EMAIL_ADRESS",
];

function getSecurityOptions(value) {
  switch (value.trim().toUpperCase()) {
    case "TSL":
    case "TLS":
    case "STARTTLS":
      return { secure: false, requireTLS: true };
    case "SSL":
      return { secure: true, requireTLS: false };
    default:
      throw new Error(
        "APP_SMTP_SECURITY_GOOGEL doit être TSL, TLS, STARTTLS ou SSL.",
      );
  }
}

function getErrorDetails(error) {
  return {
    code: error?.code ?? "inconnu",
    command: error?.command ?? "inconnue",
    responseCode: error?.responseCode ?? "inconnu",
    message: error?.message ?? String(error),
  };
}

async function main() {
  const missingVariables = requiredVariables.filter(
    (name) => !process.env[name]?.trim(),
  );
  if (missingVariables.length > 0) {
    throw new Error(
      `Variables d'environnement obligatoires manquantes : ${missingVariables.join(", ")}`,
    );
  }

  const values = Object.fromEntries(
    requiredVariables.map((name) => [name, process.env[name].trim()]),
  );
  const port = Number(values.APP_SMTP_PORT_GOOGLE);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("APP_SMTP_PORT_GOOGLE doit être un port valide (1-65535).");
  }

  const password = values.APP_PASSWORD_GOOGLE.replace(/\s+/g, "");
  if (password.length !== 16) {
    throw new Error(
      "APP_PASSWORD_GOOGLE doit contenir 16 caractères après suppression des espaces.",
    );
  }

  const securityOptions = getSecurityOptions(
    values.APP_SMTP_SECURITY_GOOGEL,
  );
  const transporter = nodemailer.createTransport({
    host: values.APP_SMTP_GOOGLE,
    port,
    ...securityOptions,
    auth: {
      user: values.APP_SMTP_USERNAME,
      pass: password,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  try {
    console.log("Vérification de la connexion SMTP...");
    await transporter.verify();
    console.log("Connexion SMTP vérifiée. Envoi de l’e-mail de diagnostic...");

    const result = await transporter.sendMail({
      from: values.APP_SMTP_FROM_EMAIL_ADRESS,
      to: values.APP_SMTP_TO_EMAIL_ADRESS,
      subject: "Diagnostic SMTP Gmail - PROTEK",
      text: `Test SMTP PROTEK envoyé le ${new Date().toISOString()}.`,
    });

    console.log("E-mail de diagnostic envoyé.");
    console.log("messageId :", result.messageId);
    console.log("accepted :", result.accepted);
  } finally {
    transporter.close();
  }
}

main().catch((error) => {
  console.error("Échec du test SMTP :", getErrorDetails(error));
  process.exitCode = 1;
});
