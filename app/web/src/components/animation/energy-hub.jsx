import { useEffect, useState } from "react"

import { cn } from "@/lib/utils"

const CYCLE = 3600 // durée d'un passage source → centre → sortie (ms)

const css = `
@keyframes eh-draw { from { clip-path: inset(-2px -2px 100% -2px) } to { clip-path: inset(-2px -2px -2px -2px) } }
@media (prefers-reduced-motion: reduce) { .eh * { animation: none !important } }
`

const colorOf = (node) => node?.color ?? "var(--foreground)"

// Câbles entre une rangée de cartes et le centre
function Wires({ count, active, color, merge, delay, step }) {
  const paths = Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.5) / count) * 100
    return merge
      ? `M ${x} 0 C ${x} 24, 50 16, 50 40`
      : `M 50 0 C 50 24, ${x} 16, ${x} 40`
  })
  const svg = {
    viewBox: "0 0 100 40",
    preserveAspectRatio: "none",
    fill: "none",
    className: "absolute inset-0 size-full overflow-visible",
  }
  const line = { vectorEffect: "non-scaling-stroke" }

  return (
    <div className="relative h-14 w-full" aria-hidden="true">
      <svg {...svg}>
        {paths.map((d) => (
          <path key={d} d={d} {...line} className="stroke-border" strokeWidth={1.5} />
        ))}
      </svg>
      {paths[active] && (
        <svg
          {...svg}
          key={step}
          style={{ animation: `eh-draw .8s cubic-bezier(.4,0,.2,1) ${delay}s both` }}
        >
          <path d={paths[active]} {...line} stroke={color} strokeWidth={2} />
        </svg>
      )}
    </div>
  )
}

function Row({ list }) {
  return (
    <div className="grid w-full auto-cols-fr grid-flow-col">
      {list.map((node) => {
        const Icon = node.icon
        return (
          <div key={node.id} className="px-1">
            <div className="flex h-full flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-2.5 text-center">
              <Icon className="size-6" strokeWidth={1.5} style={{ color: colorOf(node) }} aria-hidden="true" />
              <span className="text-xs leading-tight font-medium">{node.label}</span>
              {node.detail && (
                <span className="text-[11px] leading-tight text-muted-foreground">{node.detail}</span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function EnergyHub({ nodes, center, className }) {
  const [step, setStep] = useState(0)

  // node.side ("in" | "out") est prioritaire, sinon on utilise la position x
  const isInput = (n) => (n.side ? n.side === "in" : n.x < 50)
  const inputs = nodes.filter(isInput)
  const outputs = nodes.filter((n) => !isInput(n))

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => setStep((s) => s + 1), CYCLE)
    return () => clearInterval(id)
  }, [])

  const from = inputs.length ? step % inputs.length : -1
  const to = outputs.length ? step % outputs.length : -1
  const color = colorOf(inputs[from])

  return (
    <div className={cn("eh flex w-full max-w-md flex-col items-center", className)}>
      <style>{css}</style>

      <Row list={inputs} />
      <Wires count={inputs.length} active={from} color={color} merge delay={0.2} step={step} />

      <div className="relative z-10 flex size-24 items-center justify-center rounded-2xl bg-card text-foreground ring-1 ring-border dark:bg-primary dark:text-primary-foreground">
        {center}
      </div>

      <Wires count={outputs.length} active={to} color={color} delay={1.1} step={step} />
      <Row list={outputs} />
    </div>
  )
}