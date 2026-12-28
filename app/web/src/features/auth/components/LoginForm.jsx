import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Link } from "react-router"
import { AlertCircle, Eye, EyeOff, Lock, Mail } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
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
import { Spinner } from "@/components/ui/spinner"
import { loginSchema } from "@/features/auth/schemas/auth.schemas"
import { applyFieldErrors, getApiError } from "@/lib/api-error"
import { TurnstileWidget } from "@/features/auth/components/TurnstileWidget"
import { notifyError } from "@/lib/notifications"
import { PasskeyButton } from "@/features/auth/components/PasskeyButton"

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

export function LoginForm({ onLogin, onGoogle, onPasskey }) {
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [captchaRequired, setCaptchaRequired] = useState(false)
  const [captchaToken, setCaptchaToken] = useState("")

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  async function onSubmit(values) {
    try {
      await onLogin?.({ ...values, captchaToken: captchaRequired ? captchaToken : undefined })
    } catch (err) {
      const { code, message, details } = getApiError(err)
      notifyError(err)

      if (
        code === "CAPTCHA_REQUIRED" ||
        details?.captchaRequired === true
      ) {
        setCaptchaRequired(true)
      }

      if (
        code === "VALIDATION_ERROR" &&
        applyFieldErrors(details, setError, ["email", "password"])
      ) {
        return
      }

      setError("root", { message })
    }
  }

  async function runAlternative(handler) {
    try {
      await handler?.()
    } catch (err) {
      notifyError(err)
      setError("root", { message: getApiError(err).message })
    }
  }

  function checkCapsLock(e) {
    setCapsLock(e.getModifierState?.("CapsLock") ?? false)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 text-center">
        <h1 className="text-2xl font-bold tracking-tight">Bon retour</h1>
        <p className="text-sm text-muted-foreground">
          Connectez-vous pour reprendre vos études de protection.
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

          {/* Mot de passe */}
          <Field data-invalid={!!errors.password}>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
              <Link
                to="/forgot-password"
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Mot de passe oublié ?
              </Link>
            </div>
            <InputGroup className="h-10">
              <InputGroupAddon>
                <Lock />
              </InputGroupAddon>
              <InputGroupInput
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                aria-invalid={!!errors.password}
                disabled={isSubmitting}
                onKeyDown={checkCapsLock}
                onKeyUp={checkCapsLock}
                {...register("password", { onBlur: () => setCapsLock(false) })}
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
            {capsLock && (
              <FieldDescription className="font-medium text-foreground">
                ⇪ Verrouillage majuscules activé
              </FieldDescription>
            )}
            <FieldError errors={[errors.password]} />
          </Field>

          {captchaRequired && (
            <TurnstileWidget onToken={setCaptchaToken} />
          )}

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Spinner />
                Connexion…
              </>
            ) : (
              "Se connecter"
            )}
          </Button>

          <FieldSeparator>ou continuer avec</FieldSeparator>

          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={isSubmitting || !onGoogle}
              onClick={() => runAlternative(onGoogle)}
            >
              <GoogleIcon />
              Google
            </Button>
            <PasskeyButton
              disabled={isSubmitting || !onPasskey}
              onClick={() => runAlternative(onPasskey)}
            >
            </PasskeyButton>
          </div>
        </FieldGroup>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link to="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
          Créer un compte
        </Link>
      </p>
    </div>
  )
}