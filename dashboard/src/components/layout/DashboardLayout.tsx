import { useEffect, useState } from "react"
import { Outlet, useNavigate } from "react-router-dom"
import { Menu, PanelLeftClose, LogOut } from "lucide-react"
import { AppSidebar } from "@/components/layout/AppSidebar"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/AuthProvider"
import { cn } from "@/lib/utils"

const SIDEBAR_KEY = "evolve-admin-sidebar-open"

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === "undefined") return true
    const stored = localStorage.getItem(SIDEBAR_KEY)
    if (stored != null) return stored === "true"
    return window.matchMedia("(min-width: 1024px)").matches
  })

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, String(sidebarOpen))
  }, [sidebarOpen])

  function handleLogout() {
    logout()
    navigate("/login")
  }

  function closeSidebar() {
    setSidebarOpen(false)
  }

  function toggleSidebar() {
    setSidebarOpen((v) => !v)
  }

  return (
    <div className="flex min-h-svh bg-background">
      <div
        className={cn(
          "sticky top-0 hidden h-svh shrink-0 overflow-hidden transition-[width] duration-200 ease-out lg:block",
          sidebarOpen ? "w-64" : "w-0",
        )}
      >
        <AppSidebar />
      </div>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={closeSidebar}
          />
          <div className="absolute inset-y-0 left-0 shadow-xl">
            <AppSidebar onNavigate={closeSidebar} />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-border/80 bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </Button>
            <p
              className={cn(
                "text-sm font-semibold tracking-tight text-foreground",
                sidebarOpen && "lg:hidden",
              )}
            >
              Evolve Admin
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden rounded-full border border-border/70 bg-muted/40 px-3 py-1.5 text-right sm:block">
              <p className="text-sm font-medium leading-none text-foreground">
                {user?.name || "Admin"}
              </p>
              <p className="mt-1 text-[11px] leading-none text-muted-foreground">{user?.email}</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="size-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
