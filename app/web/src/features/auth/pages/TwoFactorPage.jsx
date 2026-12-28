"use client"

import { useLocation, useNavigate } from "react-router"

import { OtpForm } from "@/features/auth/components/OtpForm"
import {
  resendTwoFactor,
  verifyTwoFactor,
} from "@/features/auth/api/auth.api"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { getSafeRedirect } from "@/features/auth/auth-navigation"
import { LocalAuthError } from "@/lib/api-error"
import { notifySuccess } from "@/lib/notifications"

export default function TwoFactorPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { refreshUser, setAuthenticatedUser } = useAuth()
  const mfaToken = location.state?.mfaToken
  const redirectTo = getSafeRedirect(location.state?.from)

  async function submit(code) {
    const result = await verifyTwoFactor({ mfaToken, code })
    if (result?.user) setAuthenticatedUser({ user: result.user })
    const authenticatedUser = await refreshUser()
    if (!authenticatedUser) {
      throw new LocalAuthError(
        "Impossible de charger votre compte. Reconnectez-vous.",
      )
    }
    notifySuccess("Authentification à deux facteurs réussie.")
    navigate(redirectTo, { replace: true })
  }

  async function resend() {
    await resendTwoFactor({ mfaToken })
  }

  if (!mfaToken) {
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">
          Session de vérification introuvable. Reconnectez-vous.
        </p>
      </main>
    )
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold">Authentification à deux facteurs</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Saisissez le code reçu par e-mail.
          </p>
        </div>
        <OtpForm
          onSubmit={submit}
          onResend={resend}
          submitLabel="Confirmer"
        />
      </div>
    </main>
  )
}