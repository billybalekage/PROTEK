"use client"

import { useLocation, useNavigate } from "react-router"

import { OtpForm } from "@/features/auth/components/OtpForm"
import {
  resendCode,
  verifyEmail,
} from "@/features/auth/api/auth.api"

export default function VerifyEmailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = location.state?.email || ""

  async function submit(code) {
    await verifyEmail({ email, code })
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
        <OtpForm
          onSubmit={submit}
          onResend={resend}
          submitLabel="Vérifier"
        />
      </div>
    </main>
  )
}