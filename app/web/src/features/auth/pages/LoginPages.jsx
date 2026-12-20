import { BatteryCharging, Fuel, ShieldCheck, SolarPanel } from "lucide-react"
import { useNavigate } from "react-router"

import { EnergyHub } from "@/components/animation/energy-hub"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { ProtekLogo } from "@/components/logod/protek-logo"
import { LoginForm } from "@/features/auth/components/LoginForm"

const sources = [
  { id: "solaire", label: "Panneau solaire", icon: SolarPanel, x: 18, y: 20, color: "var(--warning)" },
  { id: "groupe", label: "Groupe électrogène", icon: Fuel, x: 82, y: 20, color: "var(--destructive)" },
  { id: "onduleur", label: "Onduleur", icon: BatteryCharging, x: 18, y: 80, color: "var(--info)" },
  { id: "protection", label: "Protection électrique", icon: ShieldCheck, x: 82, y: 80, color: "var(--success)" },
]

function LoginPages() {
  const navigate = useNavigate()

  async function handleLogin(values) {
    await new Promise((r) => setTimeout(r, 1200)) // simule le réseau
    console.log("login", values)
    navigate("/")
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="flex h-14 items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <ProtekLogo className="size-7" />
            <span className="text-lg font-extrabold tracking-tight">PROTEK</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className="grid flex-1 lg:grid-cols-2">
        <div className="hidden items-center justify-center p-10 lg:flex">
          <EnergyHub nodes={sources} center={<ProtekLogo className="size-12" />} />
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-sm">
            <LoginForm onLogin={handleLogin} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPages