import {
  BookOpen,
  CalendarCheck,
  CalendarClock,
  Clock,
  Frame,
  Globe,
  Handshake,
  Landmark,
  Languages,
  LayoutDashboard,
  MapPin,
  Palette,
  ScanLine,
  Ticket,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react"
import { ROLES_SISTEMA } from "@/modules/identidad/domain/usuario"

export const ADMIN_ROLES = ROLES_SISTEMA

export type AdminRole = (typeof ADMIN_ROLES)[number]

export const ROLE_LABELS: Record<AdminRole, string> = {
  operator: "Operador",
  curator: "Curador",
  inventory_manager: "Encargado de inventario",
  guide: "Guía",
}

export type AdminNavItem = {
  label: string
  href: string
  description: string
  icon: LucideIcon
  roles: readonly AdminRole[]
}

const ALL_ROLES = ADMIN_ROLES

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    label: "Panel",
    href: "/admin",
    description: "Resumen del backoffice y accesos a tus secciones.",
    icon: LayoutDashboard,
    roles: ALL_ROLES,
  },
  {
    label: "Taquilla",
    href: "/admin/taquilla",
    description: "Venta y emisión de entradas.",
    icon: Ticket,
    roles: ["operator"],
  },
  {
    label: "Validar boleto",
    href: "/admin/validar",
    description: "Validación de boletos por QR o datos del visitante.",
    icon: ScanLine,
    roles: ["operator"],
  },
  {
    label: "Reservas",
    href: "/admin/reservas",
    description: "Gestión de reservas de visitantes.",
    icon: CalendarCheck,
    roles: ["operator"],
  },
  {
    label: "Guías",
    href: "/admin/guias",
    description: "Asignación y consulta de guías.",
    icon: Users,
    roles: ["operator"],
  },
  {
    label: "Horarios",
    href: "/admin/horarios",
    description: "Planificación de horarios del museo.",
    icon: Clock,
    roles: ["operator"],
  },
  {
    label: "Visitas guiadas",
    href: "/admin/visitas-guiadas",
    description: "Programación de visitas guiadas.",
    icon: BookOpen,
    roles: ["operator"],
  },
  {
    label: "Museos externos",
    href: "/admin/museos-externos",
    description: "Catálogo de museos colaboradores.",
    icon: Landmark,
    roles: ["curator"],
  },
  {
    label: "Ubicaciones",
    href: "/admin/ubicaciones",
    description: "Consulta y gestión de ubicaciones.",
    icon: MapPin,
    roles: ["curator"],
  },
  {
    label: "Exposiciones",
    href: "/admin/exposiciones",
    description: "Curaduría y planificación de exposiciones.",
    icon: Palette,
    roles: ["curator"],
  },
  {
    label: "Convenios",
    href: "/admin/convenios",
    description: "Acuerdos con instituciones colaboradoras.",
    icon: Handshake,
    roles: ["curator"],
  },
  {
    label: "Obras",
    href: "/admin/obras",
    description: "Consulta de obras del inventario del museo.",
    icon: Frame,
    roles: ["curator", "inventory_manager"],
  },
  {
    label: "Reubicar obras",
    href: "/admin/obras/reubicar",
    description: "Reubicación de obras en tránsito.",
    icon: Truck,
    roles: ["inventory_manager"],
  },
  {
    label: "Ubicaciones (consulta)",
    href: "/admin/ubicaciones",
    description: "Consulta de ubicaciones de las obras.",
    icon: MapPin,
    roles: ["inventory_manager"],
  },
  {
    label: "Mis visitas",
    href: "/admin/mis-visitas",
    description: "Visitas guiadas asignadas.",
    icon: Globe,
    roles: ["guide"],
  },
  {
    label: "Mis idiomas",
    href: "/admin/mis-idiomas",
    description: "Idiomas acreditados para las visitas.",
    icon: Languages,
    roles: ["guide"],
  },
  {
    label: "Mi horario",
    href: "/admin/mi-horario",
    description: "Disponibilidad y horario personal.",
    icon: CalendarClock,
    roles: ["guide"],
  },
]

export function isAdminRole(
  value: string | null | undefined,
): value is AdminRole {
  return (
    typeof value === "string" &&
    (ADMIN_ROLES as readonly string[]).includes(value)
  )
}

/**
 * Secciones permitidas por los roles del usuario. Sin roles solo queda el Panel.
 * Si varios roles comparten la misma ruta se muestra una sola vez.
 */
export function getNavItems(
  roles: AdminRole | readonly AdminRole[] | null | undefined,
): AdminNavItem[] {
  const activos: readonly AdminRole[] = roles
    ? Array.isArray(roles)
      ? roles
      : [roles as AdminRole]
    : []

  if (activos.length === 0) {
    return ADMIN_NAV_ITEMS.filter((item) => item.href === "/admin")
  }

  const vistos = new Set<string>()
  return ADMIN_NAV_ITEMS.filter((item) => {
    const permitido = item.roles.some((rol) => activos.includes(rol))
    if (!permitido || vistos.has(item.href)) return false
    vistos.add(item.href)
    return true
  })
}

export function isActiveHref(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin"
  return pathname === href || pathname.startsWith(`${href}/`)
}
