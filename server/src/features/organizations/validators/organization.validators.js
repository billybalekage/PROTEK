const { z } = require("zod");

const requiredText = (min, max, message) =>
  z.string().trim().min(min, message).max(max);

const optionalText = (max) =>
  z.string().trim().min(1).max(max).optional();

const create = z.object({
  body: z
    .object({
      name: requiredText(2, 150, "La raison sociale est trop courte."),
      country: requiredText(2, 100, "Le pays est requis."),
      city: requiredText(2, 100, "La ville est requise."),
      sector: z.enum([
        "ELECTRICAL_INSTALLATION",
        "ENGINEERING_OFFICE",
        "OTHER",
      ]),
      teamSize: z.enum([
        "ONE_TO_TWO",
        "THREE_TO_FIVE",
        "SIX_TO_TWENTY",
        "MORE_THAN_TWENTY",
      ]),
      rccm: optionalText(100),
      taxId: optionalText(100),
      address: optionalText(255),
      phone: z
        .string()
        .trim()
        .regex(/^\+?[0-9 ()-]{7,30}$/, "Numéro de téléphone invalide.")
        .optional(),
      professionalEmail: z
        .string()
        .trim()
        .toLowerCase()
        .email("Adresse e-mail professionnelle invalide.")
        .optional(),
    })
    .strict(),
});

module.exports = { create };
