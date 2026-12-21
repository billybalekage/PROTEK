"use client"

import { useNavigate } from "react-router"

import { forgotPassword } from "@/features/auth/api/auth.api"
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPassword"

export default function ForgetPasswordPage() {
  const navigate = useNavigate()

  async function submit(email) {
    await forgotPassword({ email })
    navigate("/reset-password", { state: { email } })
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold">Mot de passe oublié</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Nous enverrons un code de réinitialisation à votre adresse e-mail.
          </p>
        </div>
        <ForgotPasswordForm onSubmit={submit} />
      </div>
    </main>
  )
}