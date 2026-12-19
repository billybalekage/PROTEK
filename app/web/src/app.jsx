import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

function App() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <span className="text-lg font-extrabold tracking-tight">PROTEK</span>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <h1 className="text-2xl">Dimensionner</h1>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Circuit 3 · Prises cuisine</CardTitle>
            <Badge className="bg-success text-success-foreground">CONFORME</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-6 text-sm tabular-nums">
              <span>Ib 16 A</span>
              <span>S 2,5 mm²</span>
              <span>ΔU 2,1 %</span>
            </div>
            <Progress value={42} />
            <p className="text-xs text-muted-foreground tabular-nums">
              ΔU 2,1 % sur 5 % admis
            </p>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button>Calculer</Button>
          <Button variant="outline">Exporter le rapport PDF</Button>
        </div>
      </main>
    </div>
  )
}

export default App