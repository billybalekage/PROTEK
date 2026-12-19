import { cn } from "@/lib/utils"

// Courbe du centre vers le nœud : part à l'horizontale, arrive à la verticale
function curvePath(cx, cy, x, y) {
  return `M ${cx} ${cy} Q ${x} ${cy} ${x} ${y}`
}

export function EnergyHub({ nodes, center, className, stagger = 0.35 }) {
  const cx = 50
  const cy = 50

  return (
    <div className={cn("relative aspect-square w-full max-w-md", className)}>
      {/* Lignes */}
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full"
        fill="none"
        aria-hidden="true"
      >
        {nodes.map((node, i) => {
          const d = curvePath(cx, cy, node.x, node.y)
          const lineDelay = 0.4 + i * stagger

          return (
            <g
              key={node.id}
              style={{ "--node-color": node.color ?? "var(--foreground)" }}
            >
              {/* Câble : se dessine une fois */}
              <path
                d={d}
                pathLength={1}
                strokeDasharray="1"
                strokeWidth={0.4}
                className="stroke-border animate-draw-line motion-reduce:animate-none"
                style={{ animationDelay: `${lineDelay}s` }}
              />
              {/* Impulsion d'énergie, dans la couleur du nœud */}
              <path
                d={d}
                pathLength={1}
                strokeDasharray="0.08 0.92"
                strokeWidth={0.7}
                strokeLinecap="round"
                className="stroke-(--node-color) animate-energy-flow motion-reduce:hidden"
                style={{ animationDelay: `${lineDelay + 1.2 + i * 0.4}s` }}
              />
            </g>
          )
        })}
      </svg>

      {/* Logo central */}
      <div className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
        <span
          className="absolute inset-0 animate-ping rounded-2xl bg-foreground/10 motion-reduce:hidden"
          style={{ animationDuration: "2.5s" }}
        />
        <div className="relative flex size-24 animate-in items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg duration-700 fade-in zoom-in-50 motion-reduce:animate-none">
          {center}
        </div>
      </div>

      {/* Illustrations */}
      {nodes.map((node, i) => {
        const Icon = node.icon
        const nodeDelay = 0.4 + i * stagger + 0.6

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
                className="flex w-28 animate-float flex-col items-center gap-2 rounded-xl border bg-card p-3 text-center shadow-sm motion-reduce:animate-none"
                style={{ animationDelay: `${i * 0.7}s` }}
              >
                <span className="rounded-lg bg-(--node-color)/15 p-2 text-(--node-color)">
                  <Icon className="size-7" strokeWidth={1.5} aria-hidden="true" />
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