import { Building2, Check, ChevronsUpDown, Plus, User } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { useNavigate } from "react-router"
import { notifyError } from "@/lib/notifications"

const ROLE_LABELS = {
  OWNER: "Propriétaire",
  ORG_ADMIN: "Administrateur",
  ING_ELECTRICIAN: "Ingénieur électricien",
  TECHNICIAN: "Technicien",
  READER: "Lecteur",
}

function WorkspaceIcon({ workspace, className }) {
  const Icon = workspace.type === "PERSONAL" ? User : Building2
  return (
    <span
      className={`flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground ${className ?? ""}`}
    >
      <Icon className="size-4" />
    </span>
  )
}

export function WorkspaceSwitcher() {
  const { isMobile } = useSidebar()
  const navigate = useNavigate()
  const {
    workspaces,
    activeWorkspace: current,
    switchWorkspace,
    isWorkspaceLoading,
  } = useAuth()

  if (!current) return null

  const handleWorkspaceSwitch = async (workspaceId) => {
    try {
      await switchWorkspace(workspaceId)
    } catch (error) {
      if (!error?.response) notifyError(error)
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              />
            }
          >
            <WorkspaceIcon workspace={current} />
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">{current.name}</span>
              <span className="truncate text-xs text-muted-foreground">
                {current.type === "PERSONAL" ? "Projets personnels" : ROLE_LABELS[current.role]}
              </span>
            </div>
            <ChevronsUpDown className="ml-auto size-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="min-w-60"
            side={isMobile ? "bottom" : "right"}
            align="start"
            sideOffset={8}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Espaces de travail
              </DropdownMenuLabel>
              {workspaces.map((workspace) => (
                <DropdownMenuItem
                  key={workspace.id}
                  disabled={isWorkspaceLoading || workspace.id === current.id}
                  onClick={() => handleWorkspaceSwitch(workspace.id)}
                  className="gap-2 p-2"
                >
                  <WorkspaceIcon workspace={workspace} className="size-6 rounded-md" />
                  <span className="flex-1 truncate">{workspace.name}</span>
                  {workspace.id === current.id && <Check className="size-4" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2 p-2 text-muted-foreground"
              onClick={() => navigate("/onboarding/organization")}
              disabled={isWorkspaceLoading}
            >
              <span className="flex size-6 items-center justify-center rounded-md border">
                <Plus className="size-4" />
              </span>
              Créer une organisation
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}