import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useNavigate } from "react-router"
import { AlertCircle } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { createOrganization } from "@/features/organizations/api/organization.api"
import { skipOrganizationOnboarding } from "@/features/organizations/onboarding"
import {
  organizationSchema,
  SECTORS,
  TEAM_SIZES,
} from "@/features/organizations/schemas/organization.schema"
import { applyFieldErrors, getApiError } from "@/lib/api-error"

const DEFAULTS = {
  name: "",
  country: "RD Congo",
  city: "",
  sector: "",
  teamSize: "",
  rccm: "",
  taxId: "",
  address: "",
  phone: "",
  professionalEmail: "",
}

const TEXT_FIELDS = [
  { name: "name", label: "Raison sociale", autoComplete: "organization" },
  { name: "country", label: "Pays", autoComplete: "country-name" },
  { name: "city", label: "Ville", autoComplete: "address-level2" },
]

const OPTIONAL_FIELDS = [
  { name: "rccm", label: "RCCM" },
  { name: "taxId", label: "Numéro d'impôt" },
  { name: "address", label: "Adresse" },
  { name: "phone", label: "Téléphone", type: "tel" },
  { name: "professionalEmail", label: "E-mail professionnel", type: "email" },
]

export default function CreateOrganizationPage() {
  const navigate = useNavigate()
  const {
    user,
    refreshWorkspaceContext,
    switchWorkspace,
  } = useAuth()
  const [createdOrganizationId, setCreatedOrganizationId] = useState(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: DEFAULTS,
  })

  async function onSubmit(values) {
    let organizationId = createdOrganizationId
    if (!organizationId) {
      const data = Object.fromEntries(
        Object.entries(values).filter(([, value]) => value !== ""),
      )
      try {
        const result = await createOrganization(data)
        organizationId = result?.organization?.id
        if (!organizationId) {
          throw new Error("Le serveur n'a pas renvoyé l'identifiant de l'entreprise.")
        }
        setCreatedOrganizationId(organizationId)
      } catch (error) {
        const { code, message, details } = getApiError(error)
        if (
          code === "VALIDATION_ERROR" &&
          applyFieldErrors(details, setError, Object.keys(DEFAULTS))
        ) {
          return
        }
        setError("root", { message })
        return
      }
    }

    try {
      const context = await refreshWorkspaceContext()
      const organizationWorkspace = context.workspaces.find(
        (workspace) =>
          workspace.type === "ORGANIZATION" &&
          workspace.organization?.id === organizationId,
      )
      if (!organizationWorkspace) {
        throw new Error(
          "Entreprise créée, mais son workspace n'apparaît pas encore dans votre compte.",
        )
      }
      await switchWorkspace(organizationWorkspace.id)
      navigate("/projects", { replace: true })
    } catch (error) {
      setError("root", {
        message:
          getApiError(error).message ||
          "L'entreprise a été créée, mais le changement de workspace a échoué.",
      })
    }
  }

  function skip() {
    skipOrganizationOnboarding(user.id)
    navigate("/projects", { replace: true })
  }

  const textField = ({ name, label, ...props }) => (
    <Field key={name} data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Input
        id={name}
        className="h-10"
        aria-invalid={!!errors[name]}
        disabled={isSubmitting || Boolean(createdOrganizationId)}
        {...props}
        {...register(name)}
      />
      <FieldError errors={[errors[name]]} />
    </Field>
  )

  const selectField = (name, label, options) => (
    <Field key={name} data-invalid={!!errors[name]}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <NativeSelect
        id={name}
        className="w-full"
        aria-invalid={!!errors[name]}
        disabled={isSubmitting || Boolean(createdOrganizationId)}
        {...register(name)}
      >
        <NativeSelectOption value="">Choisir…</NativeSelectOption>
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <FieldError errors={[errors[name]]} />
    </Field>
  )

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold">Créer votre entreprise</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Vous en serez le propriétaire.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup className="gap-5">
            {errors.root && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{errors.root.message}</AlertDescription>
              </Alert>
            )}

            {TEXT_FIELDS.map(textField)}
            {selectField("sector", "Secteur d'activité", SECTORS)}
            {selectField("teamSize", "Taille de l'équipe", TEAM_SIZES)}

            <details>
              <summary className="cursor-pointer text-sm font-medium">
                Informations facultatives
              </summary>
              <div className="mt-4 flex flex-col gap-5">
                {OPTIONAL_FIELDS.map(textField)}
              </div>
            </details>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || Boolean(createdOrganizationId)}
            >
              {isSubmitting ? (
                <>
                  <Spinner />
                  Création…
                </>
              ) : (
                createdOrganizationId
                  ? "Finaliser la création"
                  : "Créer l'entreprise"
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={isSubmitting || Boolean(createdOrganizationId)}
              onClick={skip}
            >
              Plus tard
            </Button>
          </FieldGroup>
        </form>
      </div>
    </main>
  )
}
