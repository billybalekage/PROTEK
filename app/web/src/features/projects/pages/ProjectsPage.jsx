import { useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router"
import { useQuery } from "@tanstack/react-query"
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
import { listProjects } from "@/features/projects/api/project.api"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { Spinner } from "@/components/ui/spinner"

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
  const {
    activeWorkspace,
    entitlements,
    planCode,
    subscriptionStatus,
    usage,
    isWorkspaceLoading,
  } = useAuth()
  const status = searchParams.get("status")
  const {
    data: projects = [],
    isLoading: isProjectsLoading,
    error,
  } = useQuery({
    queryKey: ["projects", activeWorkspace?.id],
    queryFn: listProjects,
    enabled: Boolean(activeWorkspace?.id) && !isWorkspaceLoading,
  })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects
      .filter((p) => !status || p.status === status)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q),
      )
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
  }, [projects, status, query])

  const title = STATUSES[status]?.title ?? "Tous les projets"
  const projectLimit = entitlements?.max_projects ?? 0
  const projectsUsed = usage?.projects?.used ?? 0
  const projectLimitReached =
    projectLimit !== -1 && projectsUsed >= projectLimit
  const canWriteProjects =
    activeWorkspace?.type === "PERSONAL" ||
    ["OWNER", "ORG_ADMIN", "ING_ELECTRICIAN", "TECHNICIAN"].includes(
      activeWorkspace?.role,
    )
  const isLoading = isWorkspaceLoading || isProjectsLoading
  const projectCreationDisabled =
    isLoading || projectLimitReached || !canWriteProjects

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
          <Button
            nativeButton={projectCreationDisabled}
            render={
              projectCreationDisabled ? undefined : <Link to="/projects/new" />
            }
            disabled={projectCreationDisabled}
          >
            <Plus />
            <span>Nouveau projet</span>
          </Button>
        </div>
      </div>

      {entitlements && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
          <div>
            <p className="font-semibold">{planCode}</p>
            <p className="text-sm text-muted-foreground">
              Abonnement : {subscriptionStatus}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">
              Projets : {projectsUsed} / {projectLimit === -1 ? "∞" : projectLimit}
            </Badge>
            <Badge variant="outline">
              Export PDF : {entitlements.export_pdf ? "inclus" : "non inclus"}
            </Badge>
            {projectLimitReached && (
              <Badge variant="destructive">Limite atteinte</Badge>
            )}
          </div>
        </section>
      )}

      {/* Grille ou état vide */}
      {isLoading ? (
        <div className="flex flex-1 items-center justify-center gap-3 text-sm text-muted-foreground">
          <Spinner className="size-5" />
          Chargement des projets…
        </div>
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">
          {error?.response?.data?.error?.message ||
            "Impossible de charger les projets de cet espace."}
        </p>
      ) : filtered.length > 0 ? (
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
              <Button
                nativeButton={projectCreationDisabled}
                render={
                  projectCreationDisabled
                    ? undefined
                    : <Link to="/projects/new" />
                }
                disabled={projectCreationDisabled}
              >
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