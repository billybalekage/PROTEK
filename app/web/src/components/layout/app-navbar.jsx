import { Link, useNavigate } from "react-router"
import { Bell, LogOut } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { ProtekLogo } from "@/components/logod/protek-logo"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { unreadNotificationsCount } from "@/mocks/workspace.mock"
import { notifySuccess } from "@/lib/notifications"

function getInitials(fullName) {
  return fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("")
}

// Bouton icône + infobulle : même style pour toutes les actions de la barre
function NavIconButton({ label, children, ...props }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost" size="icon" aria-label={label} {...props} />}>
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function AppNavbar() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  async function handleLogout() {
    try {
      await logout()
      notifySuccess("Vous êtes déconnecté.")
    } finally {
      // Même si le serveur ne répond pas, le token local est effacé par logout()
      navigate("/login", { replace: true })
    }
  }

  const notificationsLabel =
    unreadNotificationsCount > 0
      ? `Notifications (${unreadNotificationsCount} non lues)`
      : "Notifications"

  return (
    <header className="sticky top-0 z-50 flex h-(--header-height) w-full shrink-0 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur sm:px-4">
      {/* Gauche : ouvrir/fermer la sidebar + logo */}
      <SidebarTrigger className="-ml-1" />
      <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
      <Link to="/projects" className="flex items-center gap-2" aria-label="PROTEK, accueil">
        <ProtekLogo className="size-7" />
        <span className="hidden text-lg font-extrabold tracking-tight sm:inline">PROTEK</span>
      </Link>

      {/* Droite : actions */}
      <div className="ml-auto flex items-center gap-1">
        <NavIconButton
          label={notificationsLabel}
          nativeButton={false}
          render={<Link to="/notifications" />}
          className="relative"
        >
          <Bell />
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-semibold text-white">
              {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
            </span>
          )}
        </NavIconButton>

        <ThemeToggle />

        <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />

        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                to="/account"
                aria-label="Paramètres du compte"
                className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            }
          >
            <Avatar>
              <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                {getInitials(user?.fullName || user?.email || "Utilisateur")}
              </AvatarFallback>
            </Avatar>
          </TooltipTrigger>
          <TooltipContent>
            <p className="font-medium">{user?.fullName || "Utilisateur"}</p>
            <p className="text-xs opacity-80">{user?.email}</p>
          </TooltipContent>
        </Tooltip>

        <NavIconButton label="Se déconnecter" onClick={handleLogout}>
          <LogOut />
        </NavIconButton>
      </div>
    </header>
  )
}