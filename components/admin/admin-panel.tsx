"use client"

import Link from "next/link"
import { CircleAlert } from "lucide-react"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useAdminSession } from "@/components/admin/admin-session"
import { ROLE_LABELS, getNavItems } from "@/lib/admin/navigation"

function AdminPanel() {
  const { usuario, roles } = useAdminSession()
  const sections = getNavItems(roles).filter((item) => item.href !== "/admin")

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold">Panel</h1>
        {roles.length > 0 ? (
          <p className="text-muted-foreground">
            Hola, {usuario.fullName}. Accesos disponibles para{" "}
            {roles.length === 1 ? "el rol" : "los roles"}{" "}
            <span className="font-medium text-foreground">
              {roles.map((role) => ROLE_LABELS[role]).join(", ")}
            </span>
            .
          </p>
        ) : (
          <p className="text-muted-foreground">
            No hay un rol activo en esta sesión.
          </p>
        )}
      </header>

      {roles.length === 0 && (
        <Card role="status" className="border border-accent/40 bg-muted/50 ring-0">
          <CardHeader className="flex flex-row items-start gap-3">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
            <div className="flex flex-col gap-1.5">
              <CardTitle>Rol no reconocido</CardTitle>
              <CardDescription>
                Tu cuenta no tiene roles asignados para acceder a las secciones
                del backoffice. Contacta al administrador.
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      {sections.length > 0 && (
        <section aria-labelledby="accesos-title" className="flex flex-col gap-3">
          <h2
            id="accesos-title"
            className="font-heading text-xl font-medium"
          >
            Accesos directos
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {sections.map((item) => {
              const Icon = item.icon
              return (
                <li key={`${item.href}-${item.label}`}>
                  <Link
                    href={item.href}
                    className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Card className="h-full transition-colors group-hover:bg-muted/40">
                      <CardHeader className="flex flex-col gap-2">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <CardTitle>{item.label}</CardTitle>
                        <CardDescription>{item.description}</CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

export { AdminPanel }
