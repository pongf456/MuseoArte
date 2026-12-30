import {
  ROLES_SISTEMA,
  type RolSistema,
} from "@/modules/identidad/domain/usuario"

// Rutas administrativas y los roles que pueden acceder a cada una.
export const ROLES_POR_RUTA: Record<string, readonly RolSistema[]> = {
  "/admin/taquilla": ["operator"],
  "/admin/validar": ["operator"],
  "/admin/reservas": ["operator"],
  "/admin/guias": ["operator"],
  "/admin/horarios": ["operator"],
  "/admin/visitas-guiadas": ["operator"],
  "/admin/museos-externos": ["curator"],
  "/admin/ubicaciones": ["curator", "inventory_manager"],
  "/admin/exposiciones": ["curator"],
  "/admin/convenios": ["curator"],
  "/admin/obras/reubicar": ["inventory_manager"],
  "/admin/obras": ["curator", "inventory_manager"],
  "/admin/mis-visitas": ["guide"],
  "/admin/mis-idiomas": ["guide"],
  "/admin/mi-horario": ["guide"],
}

function normalizarRuta(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1)
  }
  return pathname
}

/** Devuelve los roles que pueden abrir la ruta, o null si no está restringida. */
export function rolesRequeridosParaRuta(
  pathname: string,
): readonly RolSistema[] | null {
  const ruta = normalizarRuta(pathname)
  for (const [prefijo, roles] of Object.entries(ROLES_POR_RUTA)) {
    if (ruta === prefijo || ruta.startsWith(`${prefijo}/`)) return roles
  }
  return null
}

export function puedeAccederRuta(
  roles: readonly string[],
  pathname: string,
): boolean {
  const requeridos = rolesRequeridosParaRuta(pathname)
  if (!requeridos) return true
  const validos = roles.filter((rol): rol is RolSistema =>
    (ROLES_SISTEMA as readonly string[]).includes(rol),
  )
  return requeridos.some((rol) => validos.includes(rol))
}
