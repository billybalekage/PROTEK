"use strict";

const { prisma } = require("../shared/infra/prisma");
const auditRepository = require("../shared/audit/audit.repository");
const { evaluatePassword } = require("../features/auth/policies/password.policy");

const isPostgres = Boolean(process.env.TEST_DATABASE_URL);
const describePostgres = isPostgres ? describe : describe.skip;

describePostgres("PostgreSQL security integration", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  test("stores anonymous and PROTEK_ADMIN audit actors safely", async () => {
    const anonymous = await auditRepository.record({
      action: "INTEGRATION_ANONYMOUS",
      details: { source: "test" },
    });
    const admin = await auditRepository.record({
      action: "INTEGRATION_ADMIN",
      userId: "PROTEK_ADMIN",
      details: { source: "test" },
    });

    const rows = await prisma.auditLog.findMany({
      where: { id: { in: [anonymous.id, admin.id] } },
      select: { id: true, userId: true, details: true },
    });
    expect(rows.find(({ id }) => id === anonymous.id)?.userId).toBeNull();
    expect(rows.find(({ id }) => id === admin.id)).toMatchObject({
      userId: null,
      details: { actor: "PROTEK_ADMIN", source: "test" },
    });
  });

  test("rejects passwords above 72 UTF-8 bytes", () => {
    const violations = evaluatePassword("é".repeat(37), {
      email: "test@example.com",
    });
    expect(violations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "TOO_LONG_BYTES" }),
      ]),
    );
  });

  test("persists the typed project status and type enums", async () => {
    const project = await prisma.project.create({
      data: {
        name: "Integration security",
        type: "SOLAR",
        status: "COMPLETED",
      },
      select: { type: true, status: true },
    });
    expect(project).toEqual({ type: "SOLAR", status: "COMPLETED" });
  });
});
