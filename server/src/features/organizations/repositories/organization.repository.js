"use strict";

const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const PUBLIC_SELECT = {
  id: true,
  name: true,
  country: true,
  city: true,
  sector: true,
  teamSize: true,
  rccm: true,
  taxId: true,
  address: true,
  phone: true,
  professionalEmail: true,
  logoUrl: true,
  createdAt: true,
  updatedAt: true,
};

const create = (data, tx) =>
  db(tx).organization.create({
    data,
    select: PUBLIC_SELECT,
  });

module.exports = { create };
