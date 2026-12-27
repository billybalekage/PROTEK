"use strict";

const { z } = require("zod");

const uuid = z.string().uuid();
const safeJsonValue = z.union([
  z.string().max(2048),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);
const safeJsonObject = z
  .object({})
  .catchall(safeJsonValue)
  .refine((value) => Object.keys(value).length <= 100);
const organizationParams = z.object({
  params: z.object({ organizationId: uuid }),
});
const memberParams = z.object({
  params: z.object({ organizationId: uuid, memberId: uuid }),
});
const projectParams = z.object({
  params: z.object({ organizationId: uuid, projectId: uuid }),
});
const invoiceParams = z.object({
  params: z.object({ organizationId: uuid, invoiceId: uuid }),
});

const kycSubmit = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      type: z.enum([
        "COMMERCIAL_REGISTER",
        "TAX_NUMBER",
        "OWNER_ID",
        "ADDRESS_PROOF",
      ]),
      encryptedFile: z.string().min(1).max(8192),
    })
    .strict(),
});

const kycDecision = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      documentId: uuid,
      status: z.enum(["APPROVED", "REJECTED", "EXPIRED"]),
      rejectionReason: z.string().trim().max(500).optional(),
    })
    .strict(),
});

const suspend = z.object({
  params: organizationParams.shape.params,
  body: z.object({ reason: z.string().trim().min(2).max(500) }).strict(),
});

const appeal = z.object({
  params: organizationParams.shape.params,
  body: z.object({ reason: z.string().trim().min(2).max(1500) }).strict(),
});

const appealResponse = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      appealId: uuid,
      response: z.string().trim().min(2).max(1500),
    })
    .strict(),
});

const forceDelete = z.object({
  params: organizationParams.shape.params,
  body: z.object({ reason: z.string().trim().min(2).max(500) }).strict(),
});

const deletionRequest = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      currentPassword: z.string().min(1).max(128),
      organizationName: z.string().trim().min(2).max(150),
      twoFactorCode: z.string().regex(/^\d{6}$/).optional(),
    })
    .strict(),
});

const invite = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      email: z.string().trim().toLowerCase().email(),
      role: z.enum([
        "ORG_ADMIN",
        "ING_ELECTRICIAN",
        "TECHNICIAN",
        "READER",
      ]),
    })
    .strict(),
});

const acceptInvitation = z.object({
  params: organizationParams.shape.params,
  body: z.object({ invitationId: uuid, token: z.string().min(20).max(512) }).strict(),
});

const roleChange = z.object({
  params: memberParams.shape.params,
  body: z
    .object({
      role: z.enum([
        "ORG_ADMIN",
        "ING_ELECTRICIAN",
        "TECHNICIAN",
        "READER",
      ]),
    })
    .strict(),
});

const blockMember = z.object({
  params: memberParams.shape.params,
  body: z.object({ reason: z.string().trim().min(2).max(500) }).strict(),
});

const reassignProjects = z.object({
  params: memberParams.shape.params,
  body: z
    .object({
      projectIds: z.array(uuid).min(1).max(100),
      targetUserId: uuid,
    })
    .strict(),
});

const transferOwner = z.object({
  params: organizationParams.shape.params,
  body: z.object({ nextOwnerId: uuid }).strict(),
});

const settings = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      country: z.string().trim().min(2).max(100).optional(),
      city: z.string().trim().min(2).max(100).optional(),
      sector: z
        .enum([
          "ELECTRICAL_INSTALLATION",
          "ENGINEERING_OFFICE",
          "OTHER",
        ])
        .optional(),
      teamSize: z
        .enum([
          "ONE_TO_TWO",
          "THREE_TO_FIVE",
          "SIX_TO_TWENTY",
          "MORE_THAN_TWENTY",
        ])
        .optional(),
      rccm: z.string().trim().max(100).optional(),
      taxId: z.string().trim().max(100).optional(),
      address: z.string().trim().max(255).optional(),
      phone: z
        .string()
        .trim()
        .regex(/^\+?[0-9 ()-]{7,30}$/)
        .optional(),
      professionalEmail: z
        .string()
        .trim()
        .toLowerCase()
        .email()
        .optional(),
      logoUrl: z
        .string()
        .url()
        .refine((value) => value.startsWith("https://"))
        .max(2048)
        .optional(),
      reportHeader: z
        .object({
          title: z.string().trim().max(150).optional(),
          address: z.string().trim().max(255).optional(),
          phone: z.string().trim().max(30).optional(),
          email: z.string().trim().email().optional(),
        })
        .strict()
        .optional(),
      doubleControl: z.boolean().optional(),
    })
    .strict(),
});

const networkProfile = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      name: z.string().trim().min(2).max(100),
      voltageRanges: z
        .array(
          z
            .object({
              min: z.number().finite().min(0).max(1_000_000),
              max: z.number().finite().min(0).max(1_000_000),
            })
            .strict()
            .refine(({ min, max }) => min <= max),
        )
        .min(1)
        .max(100),
      cutoffs: z
        .array(
          z
            .object({
              min: z.number().finite().min(0).max(1_000_000),
              max: z.number().finite().min(0).max(1_000_000),
            })
            .strict()
            .refine(({ min, max }) => min <= max),
        )
        .min(1)
        .max(100),
    })
    .strict(),
});

const catalog = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      componentType: z.enum([
        "CABLE",
        "BREAKER",
        "RCD",
        "INVERTER",
        "BATTERY",
      ]),
      reference: z.string().trim().min(1).max(100),
      technicalData: safeJsonObject,
    })
    .strict(),
});

const validation = z.object({
  params: projectParams.shape.params,
  body: z
    .object({
      status: z.enum(["DRAFT", "PENDING_REVIEW", "VALIDATED"]),
      reason: z.string().trim().max(500).optional(),
    })
    .strict(),
});

const subscription = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      status: z.enum(["TRIAL", "ACTIVE", "PAST_DUE", "CANCELLED"]),
      seatCount: z.number().int().min(1).max(10000),
      trialEndsAt: z.string().datetime().optional(),
      currentPeriodEnd: z.string().datetime().optional(),
    })
    .strict(),
});

const invoice = z.object({
  params: organizationParams.shape.params,
  body: z
    .object({
      amount: z.number().positive().max(1_000_000_000),
      currency: z.string().trim().length(3).toUpperCase(),
      dueAt: z.string().datetime(),
    })
    .strict(),
});

module.exports = {
  organizationParams,
  memberParams,
  projectParams,
  invoiceParams,
  kycSubmit,
  kycDecision,
  suspend,
  appeal,
  appealResponse,
  forceDelete,
  deletionRequest,
  invite,
  acceptInvitation,
  roleChange,
  blockMember,
  reassignProjects,
  transferOwner,
  settings,
  networkProfile,
  catalog,
  validation,
  subscription,
  invoice,
};
