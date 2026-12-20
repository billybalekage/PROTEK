import { Outlet } from "react-router"

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppNavbar } from "@/components/layout/app-navbar"
import { AppSidebar } from "@/components/layout/app-sidebar"

// Navbar sur toute la largeur en haut, sidebar en dessous à gauche, contenu à droite.
// --header-height sert à la fois à la navbar et au décalage de la sidebar.
export function AppLayout() {
  return (
    <SidebarProvider className="flex-col [--header-height:3.5rem]">
      <AppNavbar />
      <div className="flex flex-1">
        <AppSidebar />
        <SidebarInset>
          <Outlet />
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}