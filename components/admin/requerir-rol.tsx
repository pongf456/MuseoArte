import { Suspense, type ReactNode } from "react"
import { redirect } from "next/navigation"
import { Skeleton } from "@/components/ui/skeleton"
import { obtenerSesionActual } from "@/modules/identidad"
import type { RolSistema } from "@/modules/identidad/domain/usuario"
import { AccesoDenegado } from "./acceso-denegado"

function CargandoContenido() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex max-w-5xl flex-col gap-6"
    >
      <span className="sr-only">Cargando contenido…</span>
      <div className="flex flex-col gap-2" aria-hidden="true">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton aria-hidden="true" className="h-64 w-full rounded-xl" />
    </div>
  )
}

// Guard de página: sin sesión redirige al login; sin rol muestra acceso denegado.
async function VerificarRol({
  roles,
  children,
}: {
  roles: readonly RolSistema[]
  children: ReactNode
}) {
  const sesion = await obtenerSesionActual()
  if (!sesion) redirect("/admin/login")

  const permitido = sesion.roles.some((rol) => roles.includes(rol))
  if (!permitido) return <AccesoDenegado />

  return children
}

// La lectura de sesión va dentro de Suspense para no bloquear la navegación.
function RequerirRol({
  roles,
  children,
}: {
  roles: readonly RolSistema[]
  children: ReactNode
}) {
  return (
    <Suspense fallback={<CargandoContenido />}>
      <VerificarRol roles={roles}>{children}</VerificarRol>
    </Suspense>
  )
}

export { RequerirRol }
