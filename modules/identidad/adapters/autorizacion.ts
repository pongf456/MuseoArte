import {
  esRolSistema,
  type RolSistema,
  type UsuarioSesion,
} from "../domain/usuario"
import { obtenerSesionActual } from "./sesion"

export type MotivoErrorAutorizacion = "sin_sesion" | "sin_rol" | "rol_invalido"

export class ErrorAutorizacion extends Error {
  readonly motivo: MotivoErrorAutorizacion

  constructor(motivo: MotivoErrorAutorizacion, mensaje: string) {
    super(mensaje)
    this.name = "ErrorAutorizacion"
    this.motivo = motivo
  }
}

export function sesionTieneRol(
  sesion: UsuarioSesion,
  requeridos: RolSistema | readonly RolSistema[],
): boolean {
  const lista = Array.isArray(requeridos) ? requeridos : [requeridos]
  return lista.some((rol) => sesion.roles.includes(rol))
}

function normalizarRolesRequeridos(
  roles: RolSistema | readonly RolSistema[],
): RolSistema[] {
  const lista = Array.isArray(roles) ? roles : [roles]
  if (lista.length === 0 || !lista.every(esRolSistema)) {
    throw new ErrorAutorizacion(
      "rol_invalido",
      "El rol requerido no es válido",
    )
  }
  return [...new Set(lista)]
}

/** Devuelve la sesión verificada desde el JWT o lanza ErrorAutorizacion. */
export async function requerirSesion(): Promise<UsuarioSesion> {
  const sesion = await obtenerSesionActual()
  if (!sesion) {
    throw new ErrorAutorizacion("sin_sesion", "No hay una sesión activa")
  }
  return sesion
}

/** Devuelve la sesión si tiene alguno de los roles requeridos; si no, lanza. */
export async function requerirRol(
  roles: RolSistema | readonly RolSistema[],
): Promise<UsuarioSesion> {
  const requeridos = normalizarRolesRequeridos(roles)
  const sesion = await obtenerSesionActual()
  if (!sesion) {
    throw new ErrorAutorizacion("sin_sesion", "No hay una sesión activa")
  }
  if (!sesionTieneRol(sesion, requeridos)) {
    throw new ErrorAutorizacion(
      "sin_rol",
      "La sesión no tiene permiso para esta acción",
    )
  }
  return sesion
}
