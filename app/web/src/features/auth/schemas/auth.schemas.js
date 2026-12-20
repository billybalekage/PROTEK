import { z } from "zod"

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Entrez votre adresse e-mail")
    .pipe(z.email("Adresse e-mail invalide")),
  password: z.string().min(1, "Entrez votre mot de passe"),
  remember: z.boolean(),
})

// Règles du mot de passe : partagées entre le schéma et la liste affichée sous le champ
export const passwordRules = [
  { id: "length", label: "8 caractères minimum", test: (v) => v.length >= 8 },
  { id: "letter", label: "Au moins une lettre", test: (v) => /[a-zA-Z]/.test(v) },
  { id: "number", label: "Au moins un chiffre", test: (v) => /\d/.test(v) },
]

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Entrez votre nom complet")
    .max(80, "80 caractères maximum"),
  email: z
    .string()
    .trim()
    .min(1, "Entrez votre adresse e-mail")
    .pipe(z.email("Adresse e-mail invalide")),
  company: z.string().trim().max(100, "100 caractères maximum").optional(),
  password: z
    .string()
    .refine(
      (v) => passwordRules.every((rule) => rule.test(v)),
      "Le mot de passe ne respecte pas toutes les règles"
    ),
  terms: z.boolean().refine((v) => v === true, "Vous devez accepter les conditions"),
})