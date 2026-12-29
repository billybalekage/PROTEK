"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { URL } = require("node:url");
const dotenv = require("dotenv");

const CONFIRMATION = "--confirm=DELETE_ALL_USERS";

async function main() {
  if (!process.argv.includes(CONFIRMATION)) {
    throw new Error(
      `Suppression annulée. Pour confirmer, relancez avec ${CONFIRMATION}.`,
    );
  }

  const serverEnvPath = path.resolve(__dirname, "../../.env");
  let serverEnv = {};
  try {
    serverEnv = dotenv.parse(fs.readFileSync(serverEnvPath));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const processDatabaseUrl = process.env.DATABASE_URL;
  const fileDatabaseUrl = serverEnv.DATABASE_URL;
  if (processDatabaseUrl && fileDatabaseUrl && processDatabaseUrl !== fileDatabaseUrl) {
    throw new Error(
      "DATABASE_URL de l'environnement et de server/.env diffèrent. Choisissez explicitement la base cible avant de continuer.",
    );
  }
  const databaseUrl = processDatabaseUrl || fileDatabaseUrl;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL est absent de server/.env et de l'environnement du processus.",
    );
  }

  // This assignment affects only this script's Node process, not other services.
  process.env.DATABASE_URL = databaseUrl;

  const { env } = require("../config/env");
  const database = new URL(env.databaseUrl);
  const databaseName = database.pathname.replace(/^\//, "");
  const databasePort = database.port || "5432";
  console.log(
    `Base ciblée : ${database.hostname}:${databasePort}/${databaseName}`,
  );
  console.warn(
    "Cette opération supprime tous les utilisateurs et les données liées configurées en cascade.",
  );

  if (process.platform === "win32" && database.hostname === "db") {
    throw new Error(
      "L'hôte 'db' est réservé au réseau Docker. Pour lancer ce script depuis Windows, configurez DATABASE_URL dans server/.env avec l'adresse de PostgreSQL accessible depuis l'hôte (par exemple 127.0.0.1).",
    );
  }

  const { prisma } = require("../config/db");
  try {
    const { count } = await prisma.user.deleteMany();
    console.log(`${count} utilisateur(s) supprimé(s).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Échec de la suppression des utilisateurs :", error.message);
  process.exitCode = 1;
});
