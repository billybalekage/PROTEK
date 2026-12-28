import { Controller } from "react-hook-form"
import { ArrowLeft, Building2, User } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Field, FieldContent, FieldDescription, FieldError, FieldLabel, FieldTitle,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"

const ACCOUNT_TYPES = [
  {
    value: "PERSONAL",
    icon: User,
    title: "Personne",
    description: "Compte professionnel individuel : électricien ou ingénieur indépendant.",
  },
  {
    value: "ENTERPRISE",
    icon: Building2,
    title: "Entreprise",
    description: "Vous créerez votre organisation après vérification de votre e-mail.",
  },
]

export function AccountTypeStep({ control, error, isSubmitting, onBack }) {
  return (
    <div className="flex flex-col gap-5 animate-in duration-300 fade-in slide-in-from-right-4 motion-reduce:animate-none">
      <Controller
        name="accountType"
        control={control}
        render={({ field }) => (
          <Field data-invalid={!!error}>
            <RadioGroup
              aria-label="Type de compte"
              value={field.value}
              onValueChange={field.onChange}
              disabled={isSubmitting}
            >
              {ACCOUNT_TYPES.map(({ value, icon: Icon, title, description }) => (
                <FieldLabel key={value} htmlFor={`account-${value}`}>
                  <Field orientation="horizontal">
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    <FieldContent>
                      <FieldTitle>{title}</FieldTitle>
                      <FieldDescription>{description}</FieldDescription>
                    </FieldContent>
                    <RadioGroupItem id={`account-${value}`} value={value} />
                  </Field>
                </FieldLabel>
              ))}
            </RadioGroup>
            <FieldError errors={[error]} />
          </Field>
        )}
      />

      <div className="flex gap-3">
        <Button type="button" variant="outline" size="lg" disabled={isSubmitting} onClick={onBack}>
          <ArrowLeft data-icon="inline-start" />
          Retour
        </Button>
        <Button type="submit" size="lg" className="flex-1" disabled={isSubmitting}>
          {isSubmitting ? (<><Spinner />Création…</>) : "Créer mon compte"}
        </Button>
      </div>
    </div>
  )
}