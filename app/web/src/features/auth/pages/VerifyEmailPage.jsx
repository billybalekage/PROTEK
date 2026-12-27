"use client"

import { useState } from "react"
import { useLocation, useNavigate } from "react-router"

import { OtpForm } from "@/features/auth/components/OtpForm"
import {
  resendCode,
  verifyEmail,
} from "@/features/auth/api/auth.api"
import { LocalAuthError } from "@/lib/api-error"

const EMAIL_STORAGE_KEY = "protek_verify_email"

export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const email =
    location.state?.email ||
    sessionStorage.getItem(EMAIL_STORAGE_KEY) ||
    ""
  const [currentPassword, setCurrentPassword] = useState("")

  async function submit(code) {
    if (!email) {
      throw new LocalAuthError(
        "Adresse e-mail manquante. Recommencez l’inscription.",
      )
    }
    if (!currentPassword) {
      throw new LocalAuthError("Saisissez votre mot de passe actuel.")
    }
    sessionStorage.setItem(EMAIL_STORAGE_KEY, email)
    await verifyEmail({ email, code, currentPassword })
    sessionStorage.removeItem(EMAIL_STORAGE_KEY)
    navigate("/login", { replace: true })
  }

  async function resend() {
    await resendCode({ email, purpose: "EMAIL_VERIFICATION" })
  }

  if (!email) {
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">
          Adresse e-mail manquante. Recommencez l’inscription.
        </p>
      </main>
    )
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold">Vérifier l’adresse e-mail</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Saisissez le code envoyé à {email}.
          </p>
        </div>
        <div className="mb-5">
          <label htmlFor="current-password" className="block text-sm font-medium">
            Mot de passe actuel <span aria-hidden="true">*</span>
          </label>
          <input
            id="current-password"
            className="mt-2 h-10 w-full rounded-md border px-3"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Votre mot de passe"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
        </div>
        <OtpForm
          onSubmit={submit}
          onResend={resend}
          submitLabel="Vérifier"
        />
      </div>
    </main>
  )
}