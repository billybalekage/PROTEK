import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Link } from "react-router"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Circle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react"

import { AccountTypeStep } from "@/features/auth/components/AccountTypeStep"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { cn } from "@/lib/utils"
import { passwordRules, registerSchema } from "@/features/auth/schemas/auth.schemas"
import { applyFieldErrors, getApiError } from "@/lib/api-error"
import { notifyError } from "@/lib/notifications"

// Champs de chaque étape : sert à valider l'étape 1 avant de passer à la suivante
const STEP_1_FIELDS = ["fullName", "phone"]
const STEP_2_FIELDS = ["email", "password", "terms"]
const STEP_3_FIELDS = ["accountType"]
const STEP_SUBTITLES = {
  1: "Commençons par vous connaître.",
  2: "Vos identifiants de connexion.",
  3: "Dernière étape : comment allez-vous utiliser PROTEK ?",
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  )
}

export function RegisterForm({ onRegister, onGoogle }) {
  const [step, setStep] = useState(1)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    setError,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      accountType: "",
      terms: false,
    },
  })

  // Valeur du mot de passe en direct, pour cocher les règles pendant la saisie
  const password = useWatch({ control, name: "password" })

  // Étape 1 → 2 : on ne valide QUE le nom et le téléphone
  async function goToStep2(e) {
    e.preventDefault()
    const valid = await trigger(STEP_1_FIELDS)
    if (valid) setStep(2)
  }

  async function goToStep3(e) {
    e.preventDefault()
    const valid = await trigger(STEP_2_FIELDS)
    if (valid) setStep(3)
  }

  async function onSubmit(values) {
    try {
      await onRegister?.(values)
    } catch (err) {
      const { code, message, details } = getApiError(err)
      notifyError(err)

      if (
        code === "VALIDATION_ERROR" &&
        applyFieldErrors(details, setError, [
          ...STEP_1_FIELDS,
          ...STEP_2_FIELDS,
          ...STEP_3_FIELDS,
        ])
      ) {
        // Si le serveur refuse le nom ou le téléphone, on revient à l'étape 1 pour le montrer
        if (details.some((d) => STEP_1_FIELDS.includes(d.field))) setStep(1)
        else if (details.some((d) => STEP_2_FIELDS.includes(d.field))) setStep(2)
        return
      }
      setError("root", { message })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Créer un compte</h1>
        <p className="text-sm text-muted-foreground">{STEP_SUBTITLES[step]}</p>
      </div>

      {/* Indicateur d'étape */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-2" aria-hidden="true">
          {[1, 2, 3].map((number) => (
            <span
              key={number}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors duration-300",
                step >= number ? "bg-primary" : "bg-border",
              )}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          Étape {step} sur 3
        </p>
      </div>

      <form
        onSubmit={
          step === 1
            ? goToStep2
            : step === 2
              ? goToStep3
              : handleSubmit(onSubmit)
        }
        noValidate
      >
        <FieldGroup className="gap-5">
          {errors.root && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          )}

          {step === 1 ? (
            <div
              key="step-1"
              className="flex flex-col gap-5 animate-in duration-300 fade-in slide-in-from-left-4 motion-reduce:animate-none"
            >
              {/* Nom complet */}
              <Field data-invalid={!!errors.fullName}>
                <FieldLabel htmlFor="fullName">Nom complet</FieldLabel>
                <InputGroup className="h-10">
                  <InputGroupAddon>
                    <User />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="fullName"
                    autoComplete="name"
                    autoFocus
                    placeholder="Jean Mukendi"
                    aria-invalid={!!errors.fullName}
                    {...register("fullName")}
                  />
                </InputGroup>
                <FieldError errors={[errors.fullName]} />
              </Field>

              {/* Téléphone */}
              <Field data-invalid={!!errors.phone}>
                <FieldLabel htmlFor="phone">Téléphone</FieldLabel>
                <InputGroup className="h-10">
                  <InputGroupAddon>
                    <Phone />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="081 234 5678"
                    aria-invalid={!!errors.phone}
                    {...register("phone")}
                  />
                </InputGroup>
                <FieldDescription>Numéro RDC ou international (+243, +250…)</FieldDescription>
                <FieldError errors={[errors.phone]} />
              </Field>

              <Button type="submit" size="lg" className="w-full">
                Continuer
                <ArrowRight data-icon="inline-end" />
              </Button>
            </div>
          ) : step === 2 ? (
            <div
              key="step-2"
              className="flex flex-col gap-5 animate-in duration-300 fade-in slide-in-from-right-4 motion-reduce:animate-none"
            >
              {/* E-mail */}
              <Field data-invalid={!!errors.email}>
                <FieldLabel htmlFor="email">Adresse e-mail</FieldLabel>
                <InputGroup className="h-10">
                  <InputGroupAddon>
                    <Mail />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="nom@entreprise.com"
                    aria-invalid={!!errors.email}
                    disabled={isSubmitting}
                    {...register("email")}
                  />
                </InputGroup>
                <FieldError errors={[errors.email]} />
              </Field>

              {/* Mot de passe + règles en direct */}
              <Field data-invalid={!!errors.password}>
                <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
                <InputGroup className="h-10">
                  <InputGroupAddon>
                    <Lock />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••••"
                    aria-invalid={!!errors.password}
                    aria-describedby="password-rules"
                    disabled={isSubmitting}
                    {...register("password")}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? <EyeOff /> : <Eye />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>

                <ul id="password-rules" className="flex flex-col gap-1 text-sm">
                  {passwordRules.map((rule) => {
                    const ok = rule.test(password ?? "")
                    return (
                      <li
                        key={rule.id}
                        className={cn(
                          "flex items-center gap-2 transition-colors",
                          ok ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {ok ? (
                          <Check className="size-3.5 text-success-subtle-foreground dark:text-success" />
                        ) : (
                          <Circle className="size-3.5" />
                        )}
                        {rule.label}
                      </li>
                    )
                  })}
                </ul>
                <FieldError errors={[errors.password]} />
              </Field>

              {/* Conditions d'utilisation */}
              <Controller
                name="terms"
                control={control}
                render={({ field }) => (
                  <Field orientation="horizontal" data-invalid={!!errors.terms} className="flex-wrap">
                    <Checkbox
                      id="terms"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      aria-invalid={!!errors.terms}
                      disabled={isSubmitting}
                    />
                    <FieldLabel htmlFor="terms" className="inline font-normal">
                      J'accepte les{" "}
                      <Link to="/conditions" className="font-medium underline underline-offset-4">
                        conditions d'utilisation
                      </Link>{" "}
                      et la{" "}
                      <Link to="/confidentialite" className="font-medium underline underline-offset-4">
                        politique de confidentialité
                      </Link>
                    </FieldLabel>
                    <FieldError errors={[errors.terms]} className="basis-full" />
                  </Field>
                )}
              />

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={() => setStep(1)}
                >
                  <ArrowLeft data-icon="inline-start" />
                  Retour
                </Button>
                <Button type="submit" size="lg" className="flex-1">
                  Continuer
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </div>
            </div>
          ) : (
            <AccountTypeStep
              control={control}
              error={errors.accountType}
              isSubmitting={isSubmitting}
              onBack={() => setStep(2)}
            />
          )}

          {/* Présent aux deux étapes */}
          <FieldSeparator>ou</FieldSeparator>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            disabled={isSubmitting}
            onClick={onGoogle}
          >
            <GoogleIcon />
            S'inscrire avec Google
          </Button>
        </FieldGroup>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
          Se connecter
        </Link>
      </p>
    </div>
  )
}