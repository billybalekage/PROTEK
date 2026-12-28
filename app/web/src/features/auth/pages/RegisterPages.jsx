import { BatteryCharging, Fuel, ShieldCheck, SolarPanel } from "lucide-react"
import { useNavigate } from "react-router"

import { EnergyHub } from "@/components/animation/energy-hub"
import { ProtekLogo } from "@/components/logod/protek-logo"
import { signup } from "@/features/auth/api/auth.api"
import { RegisterForm } from "@/features/auth/components/Register"

const sources = [
  { id: "solaire", label: "Panneau solaire", icon: SolarPanel, x: 18, y: 20, color: "var(--warning)" },
  { id: "groupe", label: "Groupe électrogène", icon: Fuel, x: 82, y: 20, color: "var(--destructive)" },
  { id: "onduleur", label: "Onduleur", icon: BatteryCharging, x: 18, y: 80, color: "var(--info)" },
  { id: "protection", label: "Protection électrique", icon: ShieldCheck, x: 82, y: 80, color: "var(--success)" },
]

export default function RegisterPages() {
  const navigate = useNavigate()

  async function handleRegister({
    fullName,
    email,
    phone,
    password,
    accountType,
  }) {
    await signup({ fullName, email, phone, password, accountType })
    sessionStorage.setItem("protek_verify_email", email)
    navigate("/verify-email", { state: { email } })
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <div className="grid flex-1 lg:grid-cols-2">
        <div className="hidden items-center justify-center p-10 lg:flex">
          <EnergyHub nodes={sources} center={<ProtekLogo className="size-12" />} />
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-sm">
            <RegisterForm onRegister={handleRegister} />
          </div>
        </div>
      </div>
    </div>
  )
}