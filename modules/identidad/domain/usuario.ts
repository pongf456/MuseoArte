// Entidades y reglas de identidad del sistema.
export const ROLES_SISTEMA = [
  "operator",
  "curator",
  "inventory_manager",
  "guide",
] as const

export type RolSistema = (typeof ROLES_SISTEMA)[number]

export function esRolSistema(valor: unknown): valor is RolSistema {
  return (
    typeof valor === "string" &&
    (ROLES_SISTEMA as readonly string[]).includes(valor)
  )
}

export function filtrarRolesValidos(valores: readonly unknown[]): RolSistema[] {
  const roles = valores.filter(esRolSistema)
  return [...new Set(roles)]
}

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase()
}

export interface Usuario {
  id: number
  email: string
  passwordHash: string
  fullName: string
  isActive: boolean
  roles: RolSistema[]
}

export interface UsuarioSesion {
  id: number
  email: string
  fullName: string
  roles: RolSistema[]
}

export function aUsuarioSesion(usuario: Usuario): UsuarioSesion {
  return {
    id: usuario.id,
    email: usuario.email,
    fullName: usuario.fullName,
    roles: [...usuario.roles],
  }
}
