import type { ReactNode } from "react"
import { redirect } from "next/navigation"
import { obtenerSesionActual } from "@/modules/identidad"
import type { RolSistema } from "@/modules/identidad/domain/usuario"
import { AccesoDenegado } from "./acceso-denegado"

// Guard de página: sin sesión redirige al login; sin rol muestra acceso denegado.
async function RequerirRol({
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

export { RequerirRol }
