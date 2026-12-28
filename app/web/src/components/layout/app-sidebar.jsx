import { Link, useLocation } from "react-router"
import { Plus, Settings } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { navGroups } from "@/components/layout/nav-config"
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher"
import { useAuth } from "@/features/auth/hooks/useAuth"

// Une entrée est active si le chemin ET les paramètres (?status=…) correspondent.
// Ainsi « Tous les projets » n'est pas actif quand on regarde les brouillons.
function useIsActive() {
  const { pathname, search } = useLocation()
  return (url) => {
    const [path, query = ""] = url.split("?")
    return pathname === path && search.replace(/^\?/, "") === query
  }
}

export function AppSidebar() {
  const { activeWorkspace, entitlements, usage, isWorkspaceLoading } = useAuth()
  const isActive = useIsActive()
  const { isMobile, setOpenMobile } = useSidebar()

  if (!activeWorkspace) return null

  // Sur mobile, la sidebar est un panneau : on le ferme après un clic sur un lien
  const closeOnMobile = () => isMobile && setOpenMobile(false)

  const isPersonal = activeWorkspace.type === "PERSONAL"
  const projectLimit = entitlements?.max_projects ?? 0
  const projectUsage = usage?.projects?.used ?? 0
  const projectLimitReached =
    projectLimit !== -1 && projectUsage >= projectLimit
  const canWriteProjects =
    isPersonal ||
    ["OWNER", "ORG_ADMIN", "ING_ELECTRICIAN", "TECHNICIAN"].includes(
      activeWorkspace.role,
    )
  const projectCreationDisabled =
    isWorkspaceLoading || projectLimitReached || !canWriteProjects

  // Filtre les groupes et les entrées selon l'espace et le rôle
  const groups = navGroups
    .filter((group) => !(group.enterpriseOnly && isPersonal))
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          !item.roles || item.roles.includes(activeWorkspace.role),
      ),
    }))
    .filter((group) => group.items.length > 0)

  const canEditSettings =
    isPersonal || ["OWNER", "ORG_ADMIN"].includes(activeWorkspace.role)

  return (
    <Sidebar
      collapsible="icon"
      className="top-(--header-height) h-[calc(100svh-var(--header-height))]!"
    >
      <SidebarHeader>
        <WorkspaceSwitcher />
      </SidebarHeader>

      <SidebarContent>
        {/* Action principale, toujours en haut */}
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={
                  projectCreationDisabled ? undefined : (
                    <Link to="/projects/new" onClick={closeOnMobile} />
                  )
                }
                disabled={projectCreationDisabled}
                tooltip="Nouveau projet"
                className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
              >
                <Plus />
                <span>Nouveau projet</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      render={<Link to={item.url} onClick={closeOnMobile} />}
                      isActive={isActive(item.url)}
                      tooltip={item.title}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {/* Paramètres de l'espace : en bas, séparés de la navigation quotidienne */}
      {canEditSettings && (
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<Link to="/organization/settings" onClick={closeOnMobile} />}
                isActive={isActive("/organization/settings")}
                tooltip={isPersonal ? "Paramètres de l'espace" : "Paramètres de l'organisation"}
              >
                <Settings />
                <span>{isPersonal ? "Paramètres de l'espace" : "Paramètres de l'organisation"}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      )}

      <SidebarRail />
    </Sidebar>
  )
}