import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

import { BatteryCharging, Fuel, ShieldCheck, SolarPanel } from "lucide-react";
import { EnergyHub } from "@/components/animation/energy-hub";
import { ProtekLogo } from "@/components/logod/protek-logo";

const sources = [
  { id: "solaire", label: "Panneau solaire", icon: SolarPanel, x: 18, y: 20, color: "var(--warning)" },
  { id: "groupe", label: "Groupe électrogène", icon: Fuel, x: 82, y: 20, color: "var(--destructive)" },
  { id: "onduleur", label: "Onduleur", icon: BatteryCharging, x: 18, y: 80, color: "var(--info)" },
  { id: "protection", label: "Protection électrique", icon: ShieldCheck, x: 82, y: 80, color: "var(--success)" },
]

function App() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <ProtekLogo className="size-7" />
            <span className="text-lg font-extrabold tracking-tight">
              PROTEK
            </span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className="grid min-h-svh lg:grid-cols-2">
        <div className="hidden items-center justify-center bg-muted p-10 lg:flex">
          <EnergyHub
            nodes={sources}
            center={<ProtekLogo className="size-12" />}
          />
        </div>

        <div className="flex items-center justify-center p-6">
          {/* formulaire de connexion ici */}
        </div>
      </div>
    </div>
  );
}

export default App;
