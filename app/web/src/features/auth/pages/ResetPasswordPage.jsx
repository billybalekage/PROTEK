"use client"

import { useLocation, useNavigate } from "react-router"

import { resetPassword } from "@/features/auth/api/auth.api"
import { ResetPasswordForm } from "@/features/auth/components/ResetPassword"

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()

  async function submit(values) {
    await resetPassword(values)
    navigate("/login", { replace: true })
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold">Réinitialiser le mot de passe</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Saisissez le code reçu puis choisissez un nouveau mot de passe.
          </p>
        </div>
        <ResetPasswordForm
          initialEmail={location.state?.email || ""}
          onSubmit={submit}
        />
      </div>
    </main>
  )
}