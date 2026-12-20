import { useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router"
import { formatDistanceToNow } from "date-fns"
import { fr } from "date-fns/locale"
import { Factory, FolderOpen, Home, Plus, Search, Sun } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { cn } from "@/lib/utils"
import { projects } from "@/mocks/workspace.mock"

// Correspondance avec les enums du backend (ProjectType, ProjectStatus)
const TYPES = {
  RESIDENTIAL: { label: "Résidentiel", icon: Home, color: "var(--info)" },
  INDUSTRIAL: { label: "Industriel", icon: Factory, color: "var(--destructive)" },
  SOLAR: { label: "Solaire", icon: Sun, color: "var(--warning)" },
}

const STATUSES = {
  DRAFT: { label: "Brouillon", title: "Brouillons", className: "bg-muted text-muted-foreground" },
  PENDING: {
    label: "En attente",
    title: "En attente de validation",
    className: "bg-warning/15 text-foreground",
  },
  COMPLETED: {
    label: "Terminé",
    title: "Projets terminés",
    className: "bg-success-subtle text-success-subtle-foreground",
  },
}

function ProjectCard({ project }) {
  const type = TYPES[project.type]
  const status = STATUSES[project.status]

  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex flex-col gap-4 rounded-xl border bg-card p-5 transition-all outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
      style={{ "--type-color": type.color }}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-lg bg-(--type-color)/15 p-2 text-(--type-color)">
          <type.icon className="size-5" />
        </span>
        <Badge className={cn("border-transparent", status.className)}>{status.label}</Badge>
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="line-clamp-1 font-semibold group-hover:underline group-hover:underline-offset-4">
          {project.name}
        </h2>
        <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
      </div>

      <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {type.label} · {project.version}
        </span>
        <span>
          Modifié {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true, locale: fr })}
        </span>
      </div>
    </Link>
  )
}

export default function ProjectsPage() {
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState("")
  const status = searchParams.get("status")

  // Filtre par statut (depuis la sidebar) puis par recherche texte
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter((p) => !status || p.status === status)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
  }, [status, query])

  const title = STATUSES[status]?.title ?? "Tous les projets"

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {/* En-tête de page */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">
            {filtered.length} projet{filtered.length > 1 ? "s" : ""}
          </p>
        </div>

        <div className="flex gap-2">
          <InputGroup className="h-9 sm:w-64">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              placeholder="Rechercher un projet…"
              aria-label="Rechercher un projet"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </InputGroup>
          <Button nativeButton={false} render={<Link to="/projects/new" />} className="sm:hidden">
            <Plus />
            <span className="sr-only">Nouveau projet</span>
          </Button>
        </div>
      </div>

      {/* Grille ou état vide */}
      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <Empty className="flex-1 border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderOpen />
            </EmptyMedia>
            <EmptyTitle>{query ? "Aucun résultat" : "Aucun projet ici"}</EmptyTitle>
            <EmptyDescription>
              {query
                ? `Aucun projet ne correspond à « ${query} ».`
                : "Créez votre premier projet pour dimensionner une installation."}
            </EmptyDescription>
          </EmptyHeader>
          {!query && (
            <EmptyContent>
              <Button nativeButton={false} render={<Link to="/projects/new" />}>
                <Plus />
                Nouveau projet
              </Button>
            </EmptyContent>
          )}
        </Empty>
      )}
    </div>
  )
}