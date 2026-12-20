import { useId } from "react"

import { cn } from "@/lib/utils"

// Courbe du centre vers le nœud : part à l'horizontale, arrive à la verticale
function curvePath(cx, cy, x, y) {
  return `M ${cx} ${cy} Q ${x} ${cy} ${x} ${y}`
}

export function EnergyHub({ nodes, center, className, stagger = 0.35 }) {
  const cx = 50
  const cy = 50
  const glowId = useId()

  return (
    <div className={cn("relative aspect-square w-full max-w-md", className)}>
      {/* Lignes */}
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full overflow-visible"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          {/* Halo lumineux : on floute le trait puis on superpose le trait net par-dessus */}
          <filter
            id={glowId}
            filterUnits="userSpaceOnUse"
            x="-10"
            y="-10"
            width="120"
            height="120"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {nodes.map((node, i) => {
          const d = curvePath(cx, cy, node.x, node.y)
          const lineDelay = 0.4 + i * stagger
          const pulseDelay = lineDelay + 0.7 + i * 0.25   // avant : + 1.2 + i * 0.4

          return (
            <g
              key={node.id}
              style={{ "--node-color": node.color ?? "var(--foreground)" }}
            >
              {/* Câble : se dessine une fois, teinté de la couleur du nœud */}
              <path
                d={d}
                pathLength={1}
                strokeDasharray="1"
                strokeWidth={0.5}
                className="stroke-(--node-color)/30 animate-draw-line motion-reduce:animate-none"
                style={{ animationDelay: `${lineDelay}s` }}
              />
              {/* Impulsion d'énergie : couleur du nœud + halo */}
              <path
                d={d}
                pathLength={1}
                strokeDasharray="0.12 0.88"
                strokeWidth={1}
                strokeLinecap="round"
                filter={`url(#${glowId})`}
                className="stroke-(--node-color) animate-energy-flow motion-reduce:hidden"
                style={{ animationDelay: `${pulseDelay}s` }}
              />
              {/* Cœur blanc de l'impulsion : effet « filament allumé » */}
              <path
                d={d}
                pathLength={1}
                strokeDasharray="0.12 0.88"
                strokeWidth={0.3}
                strokeLinecap="round"
                className="stroke-white/90 animate-energy-flow motion-reduce:hidden"
                style={{ animationDelay: `${pulseDelay}s` }}
              />
            </g>
          )
        })}
      </svg>

      {/* Logo central */}
      <div className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
        {/* Halo qui respire derrière le logo */}
        <span className="absolute -inset-4 animate-hub-glow rounded-3xl bg-warning blur-2xl dark:bg-primary motion-reduce:hidden" />
        <div className="relative flex size-24 animate-in items-center justify-center rounded-2xl bg-card text-foreground shadow-lg ring-1 ring-border duration-700 fade-in zoom-in-50 dark:bg-primary dark:text-primary-foreground dark:ring-white/20 motion-reduce:animate-none">
          {center}
        </div>
      </div>

      {/* Illustrations */}
      {nodes.map((node, i) => {
        const Icon = node.icon
        const lineDelay = 0.4 + i * stagger
        const nodeDelay = lineDelay + 0.6
        const pulseDelay = lineDelay + 0.7 + i * 0.25

        return (
          <div
            key={node.id}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${node.x}%`,
              top: `${node.y}%`,
              "--node-color": node.color ?? "var(--foreground)",
            }}
          >
            <div
              className="animate-in duration-500 fade-in zoom-in-90 slide-in-from-bottom-2 motion-reduce:animate-none"
              style={{ animationDelay: `${nodeDelay}s`, animationFillMode: "both" }}
            >
              <div
                className="flex w-28 animate-float flex-col items-center gap-2 rounded-xl border border-(--node-color)/30 bg-card p-3 text-center shadow-sm motion-reduce:animate-none"
                style={{ animationDelay: `${i * 0.7}s` }}
              >
                {/* L'icône s'allume quand l'impulsion part du nœud (même délai, même durée) */}
                <span
                  className="rounded-lg bg-(--node-color)/15 p-2 text-(--node-color) animate-node-glow motion-reduce:animate-none"
                  style={{ animationDelay: `${pulseDelay}s` }}
                >
                  <Icon
                    className="size-7 drop-shadow-[0_0_6px_var(--node-color)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
                <span className="text-xs leading-tight font-medium text-muted-foreground">
                  {node.label}
                </span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}