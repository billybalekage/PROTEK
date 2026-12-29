import { Monitor, Moon, Sun } from "lucide-react"

import { useTheme } from "@/components/layout/theme-context"
import { Button } from "@/components/ui/button"

const THEMES = [
  { value: "light", label: "Clair", icon: Sun },
  { value: "dark", label: "Sombre", icon: Moon },
  { value: "system", label: "Système", icon: Monitor },
]

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-bold">Paramètres</h1>

      <section className="flex flex-col gap-4 rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Apparence</h2>
        <div className="flex flex-wrap gap-2">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <Button
              key={value}
              variant={theme === value ? "default" : "outline"}
              aria-pressed={theme === value}
              onClick={() => setTheme(value)}
            >
              <Icon />
              {label}
            </Button>
          ))}
        </div>
      </section>
    </main>
  )
}