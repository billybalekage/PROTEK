"use strict";

const { prisma } = require("../src/shared/infra/prisma");

// Tarifs et quotas PROPOSÉS, à valider. -1 = illimité.
const PLANS = [
  { code: "FREE_PERSONAL", name: "Basic", targetType: "PERSONAL", price: 0,
    features: { max_projects: 3, max_members: 1, export_pdf: false } },
  { code: "PRO_PERSONAL", name: "Pro", targetType: "PERSONAL", price: 10,
    features: { max_projects: -1, max_members: 1, export_pdf: true } },
  { code: "TEAM_PRO", name: "Équipe Pro", targetType: "ORGANIZATION", price: 10,
    features: { max_projects: -1, max_members: 10, export_pdf: true } },
  { code: "ENTERPRISE", name: "Entreprise", targetType: "ORGANIZATION", price: 0,
    features: { max_projects: -1, max_members: -1, export_pdf: true } },
];

async function main() {
  for (const { features, ...plan } of PLANS) {
    // update vide : relancer le script n'écrase pas vos réglages
    const { id: planId } = await prisma.plan.upsert({
      where: { code: plan.code },
      create: { ...plan, currency: "USD" },
      update: {},
    });
    for (const [key, value] of Object.entries(features)) {
      await prisma.planFeature.upsert({
        where: { planId_key: { planId, key } },
        create: { planId, key, value },
        update: {},
      });
    }
  }
}

main()
  .catch((error) => {
    console.error("Échec du seed des plans.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });