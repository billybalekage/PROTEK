import { z } from "zod"

export const SECTORS = [
  { value: "ELECTRICAL_INSTALLATION", label: "Installation électrique" },
  { value: "ENGINEERING_OFFICE", label: "Bureau d'études" },
  { value: "OTHER", label: "Autre" },
]

export const TEAM_SIZES = [
  { value: "ONE_TO_TWO", label: "1 à 2 personnes" },
  { value: "THREE_TO_FIVE", label: "3 à 5 personnes" },
  { value: "SIX_TO_TWENTY", label: "6 à 20 personnes" },
  { value: "MORE_THAN_TWENTY", label: "Plus de 20 personnes" },
]

const required = (min, max, message) =>
  z.string().trim().min(min, message).max(max, `${max} caractères maximum`)
const limited = (max) => z.string().trim().max(max, `${max} caractères maximum`)
const optional = (schema) => z.union([z.literal(""), schema])

export const organizationSchema = z.object({
  name: required(2, 150, "Entrez la raison sociale"),
  country: required(2, 100, "Entrez le pays"),
  city: required(2, 100, "Entrez la ville"),
  sector: z.enum(SECTORS.map(({ value }) => value), {
    error: "Choisissez un secteur",
  }),
  teamSize: z.enum(TEAM_SIZES.map(({ value }) => value), {
    error: "Choisissez la taille de l'équipe",
  }),
  rccm: limited(100),
  taxId: limited(100),
  address: limited(255),
  phone: optional(
    z
      .string()
      .trim()
      .regex(/^\+?[0-9 ()-]{7,30}$/, "Numéro de téléphone invalide"),
  ),
  professionalEmail: optional(
    z.string().trim().pipe(z.email("Adresse e-mail invalide")),
  ),
})
