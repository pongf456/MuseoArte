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
  const { role, roleParam, isDevelopment } = useAdminSession()
  const sections = getNavItems(role).filter((item) => item.href !== "/admin")

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold">Panel</h1>
        {role ? (
          <p className="text-muted-foreground">
            Accesos disponibles para el rol{" "}
            <span className="font-medium text-foreground">
              {ROLE_LABELS[role]}
            </span>
            .
          </p>
        ) : (
          <p className="text-muted-foreground">
            No hay un rol activo en esta sesión.
          </p>
        )}
      </header>

      {!role && (
        <Card role="status" className="border border-accent/40 bg-muted/50 ring-0">
          <CardHeader className="flex flex-row items-start gap-3">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-primary"
            />
            <div className="flex flex-col gap-1.5">
              <CardTitle>Rol no reconocido</CardTitle>
              <CardDescription>
                {isDevelopment ? (
                  <>
                    {roleParam
                      ? `El rol «${roleParam}» no es válido. `
                      : ""}
                    En desarrollo puedes elegir un rol añadiendo{" "}
                    <code className="rounded bg-background px-1 py-0.5 font-mono text-xs">
                      ?rol=operator
                    </code>
                    ,{" "}
                    <code className="rounded bg-background px-1 py-0.5 font-mono text-xs">
                      ?rol=curator
                    </code>
                    ,{" "}
                    <code className="rounded bg-background px-1 py-0.5 font-mono text-xs">
                      ?rol=inventory_manager
                    </code>{" "}
                    o{" "}
                    <code className="rounded bg-background px-1 py-0.5 font-mono text-xs">
                      ?rol=guide
                    </code>{" "}
                    a la URL.
                  </>
                ) : (
                  "Inicia sesión para acceder a las secciones de tu rol."
                )}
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
                <li key={item.href}>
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
