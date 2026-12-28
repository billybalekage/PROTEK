import { BatteryCharging, Fuel, ShieldCheck, SolarPanel } from "lucide-react"
import { useLocation, useNavigate } from "react-router"

import { EnergyHub } from "@/components/animation/energy-hub"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { ProtekLogo } from "@/components/logod/protek-logo"
import {
  authenticateWithPasskey,
  login,
} from "@/features/auth/api/auth.api"
import { LoginForm } from "@/features/auth/components/LoginForm"
import { getApiError, LocalAuthError } from "@/lib/api-error"
import { notifySuccess } from "@/lib/notifications"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { getSafeRedirect } from "@/features/auth/auth-navigation"

const sources = [
  { id: "solaire", label: "Panneau solaire", icon: SolarPanel, x: 18, y: 20, color: "var(--warning)" },
  { id: "groupe", label: "Groupe électrogène", icon: Fuel, x: 82, y: 20, color: "var(--destructive)" },
  { id: "onduleur", label: "Onduleur", icon: BatteryCharging, x: 18, y: 80, color: "var(--info)" },
  { id: "protection", label: "Protection électrique", icon: ShieldCheck, x: 82, y: 80, color: "var(--success)" },
]

function LoginPages() {
  const navigate = useNavigate()
  const location = useLocation()
  const { refreshUser, setAuthenticatedUser } = useAuth()
  const redirectTo = getSafeRedirect(location.state?.from)

  async function handleLogin({ email, password }) {
    try {
      const result = await login({ email, password })

      if (result?.status === "MFA_REQUIRED") {
        navigate("/two-factor", {
          state: { mfaToken: result.mfaToken, from: location.state?.from },
        })
        return
      }

      if (result?.user) setAuthenticatedUser({ user: result.user })
      const authenticatedUser = await refreshUser()
      if (!authenticatedUser) {
        throw new LocalAuthError(
          "Impossible de charger votre compte. Reconnectez-vous.",
        )
      }
      notifySuccess("Connexion réussie.")
      navigate(redirectTo, { replace: true })
    } catch (err) {
      if (getApiError(err).code === "EMAIL_NOT_VERIFIED") {
        sessionStorage.setItem("protek_verify_email", email)
        navigate("/verify-email", { state: { email } })
        return
      }
      throw err
    }
  }

  async function handlePasskey() {
    const result = await authenticateWithPasskey()
    if (result?.status === "MFA_REQUIRED") {
      navigate("/two-factor", {
        state: { mfaToken: result.mfaToken, from: location.state?.from },
      })
      return
    }
    if (result?.user) setAuthenticatedUser({ user: result.user })
    const authenticatedUser = await refreshUser()
    if (!authenticatedUser) {
      throw new LocalAuthError(
        "Impossible de charger votre compte. Reconnectez-vous.",
      )
    }
    notifySuccess("Connexion réussie avec votre clé d’accès.")
    navigate(redirectTo, { replace: true })
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <div className="grid flex-1 lg:grid-cols-2">
        <div className="hidden items-center justify-center p-10 lg:flex">
          <EnergyHub nodes={sources} center={<ProtekLogo className="size-12" />} />
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-sm">
            <LoginForm onLogin={handleLogin} onPasskey={handlePasskey} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPages