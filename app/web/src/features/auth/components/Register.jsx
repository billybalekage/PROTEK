import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Link } from "react-router"
import { AlertCircle, Building2, Check, Circle, Eye, EyeOff, Lock, Mail, User } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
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
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { passwordRules, registerSchema } from "@/features/auth/schemas/auth.schemas"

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
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", company: "", password: "", terms: false },
  })

  // Valeur du mot de passe en direct, pour cocher les règles pendant la saisie
  const password = useWatch({ control, name: "password" })

  async function onSubmit(values) {
    try {
      await onRegister?.(values)
    } catch (err) {
      // 409 = e-mail déjà utilisé : on affiche l'erreur sous le bon champ
      if (err?.response?.status === 409) {
        setError("email", { message: "Un compte existe déjà avec cette adresse e-mail" })
        return
      }
      setError("root", {
        message:
          err?.response?.data?.message ??
          "Impossible de créer le compte pour le moment. Réessayez dans un instant.",
      })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Créer un compte</h1>
        <p className="text-sm text-muted-foreground">
          Dimensionnez vos protections électriques en quelques minutes.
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
                disabled={isSubmitting}
                {...register("fullName")}
              />
            </InputGroup>
            <FieldError errors={[errors.fullName]} />
          </Field>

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
                placeholder="nom@entreprise.com"
                aria-invalid={!!errors.email}
                disabled={isSubmitting}
                {...register("email")}
              />
            </InputGroup>
            <FieldError errors={[errors.email]} />
          </Field>

          {/* Entreprise (facultatif) */}
          <Field data-invalid={!!errors.company}>
            <FieldLabel htmlFor="company">
              Entreprise <span className="font-normal text-muted-foreground">(facultatif)</span>
            </FieldLabel>
            <InputGroup className="h-10">
              <InputGroupAddon>
                <Building2 />
              </InputGroupAddon>
              <InputGroupInput
                id="company"
                autoComplete="organization"
                placeholder="Bureau d'études, installateur…"
                aria-invalid={!!errors.company}
                disabled={isSubmitting}
                {...register("company")}
              />
            </InputGroup>
            <FieldError errors={[errors.company]} />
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
                placeholder="••••••••"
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

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Spinner />
                Création du compte…
              </>
            ) : (
              "Créer mon compte"
            )}
          </Button>

          <FieldSeparator>ou</FieldSeparator>

          <Button type="button" variant="outline" size="lg" className="w-full" disabled={isSubmitting} onClick={onGoogle}>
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