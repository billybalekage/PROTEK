import { z } from "zod"

// Doit rester identique au backend : server/src/config/auth.js → password.minLength
export const PASSWORD_MIN_LENGTH = 10

const email = z
  .string()
  .trim()
  .min(1, "Entrez votre adresse e-mail")
  .max(254, "Adresse e-mail trop longue")
  .pipe(z.email("Adresse e-mail invalide"))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Entrez votre mot de passe").max(128, "Mot de passe trop long"),
})

// Règles affichées sous le champ ET utilisées par le schéma.
// Les autres règles du backend (mot de passe trop courant, contient l'e-mail)
// sont vérifiées par le serveur et affichées sous le champ en cas de refus.
export const passwordRules = [
  {
    id: "length",
    label: `${PASSWORD_MIN_LENGTH} caractères minimum`,
    test: (v) => v.length >= PASSWORD_MIN_LENGTH,
  },
  { id: "number", label: "Au moins un chiffre", test: (v) => /\d/.test(v) },
  {
    id: "bytes",
    label: "72 octets maximum",
    test: (v) => new TextEncoder().encode(v).length <= 72,
  },
]

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Entrez votre nom complet")
    .max(100, "100 caractères maximum")
    .regex(/^[\p{L}\p{M}'. -]+$/u, "Lettres, espaces, apostrophes et tirets uniquement"),
  email,
  phone: z
    .string()
    .trim()
    .min(1, "Entrez votre numéro de téléphone")
    .regex(/^\+?[\d\s().-]{8,20}$/, "Numéro invalide (ex : 081 234 5678 ou +243 81 234 5678)"),
  password: z
    .string()
    .refine(
      (v) => passwordRules.every((rule) => rule.test(v)),
      "Le mot de passe ne respecte pas toutes les règles"
    ),
  accountType: z.enum(["PERSONAL", "ENTERPRISE"], {
    error: "Choisissez un type de compte",
  }),
  terms: z.boolean().refine((v) => v === true, "Vous devez accepter les conditions"),
})