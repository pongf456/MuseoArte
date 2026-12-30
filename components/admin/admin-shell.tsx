"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogOutIcon, MenuIcon, XIcon } from "lucide-react"
import { Toaster } from "sonner"
import { cerrarSesionAction } from "@/app/admin/cerrar-sesion-action"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAdminSession } from "@/components/admin/admin-session"
import {
  ROLE_LABELS,
  getNavItems,
  isActiveHref,
} from "@/lib/admin/navigation"
import { cn } from "@/lib/utils"

function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { usuario, roles } = useAdminSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const items = getNavItems(roles)

  useEffect(() => {
    if (!menuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuOpen}
          aria-controls="admin-sidebar"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <XIcon aria-hidden="true" />
          ) : (
            <MenuIcon aria-hidden="true" />
          )}
        </Button>
        <Link
          href="/admin"
          className="rounded-md font-heading text-xl font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          MuseoArte
        </Link>
        <Badge variant="secondary" className="hidden sm:inline-flex">
          Backoffice
        </Badge>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden flex-col items-end leading-tight sm:flex">
            <span className="text-sm font-medium">{usuario.fullName}</span>
            <span className="text-xs text-muted-foreground">
              {usuario.email}
            </span>
          </div>
          {roles.length > 0 ? (
            roles.map((role) => (
              <Badge key={role} variant="outline" className="hidden md:inline-flex">
                {ROLE_LABELS[role]}
              </Badge>
            ))
          ) : (
            <Badge variant="outline">Sin rol</Badge>
          )}
          <form action={cerrarSesionAction}>
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              aria-label="Cerrar sesión"
            >
              <LogOutIcon aria-hidden="true" />
              <span className="hidden sm:inline">Cerrar sesión</span>
              <span className="sr-only sm:hidden">Cerrar sesión</span>
            </Button>
          </form>
        </div>
      </header>

      <div className="flex flex-1">
        <div
          aria-hidden="true"
          className={cn(
            "fixed inset-0 z-40 bg-foreground/40 md:hidden",
            menuOpen ? "block" : "hidden"
          )}
          onClick={closeMenu}
        />

        <aside
          id="admin-sidebar"
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r bg-sidebar text-sidebar-foreground transition-transform md:sticky md:top-14 md:z-auto md:h-[calc(100dvh-3.5rem)] md:w-64 md:translate-x-0 md:visible",
            menuOpen
              ? "visible translate-x-0"
              : "invisible -translate-x-full"
          )}
        >
          <div className="flex h-14 items-center justify-between border-b px-4 md:hidden">
            <span className="font-heading text-lg font-medium">Menú</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Cerrar menú de navegación"
              onClick={closeMenu}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </div>
          <nav
            aria-label="Navegación del backoffice"
            className="flex flex-1 flex-col overflow-y-auto p-3"
          >
            <ul className="flex flex-col gap-1">
              {items.map((item) => {
                const Icon = item.icon
                const active = isActiveHref(pathname, item.href)
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={closeMenu}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  )
}

export { AdminShell }
