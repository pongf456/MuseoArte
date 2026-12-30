import {
  aUsuarioSesion,
  normalizarEmail,
  type UsuarioSesion,
} from "../domain/usuario"
import type { FirmadorJwt } from "../ports/out/firmador-jwt"
import type { RepositorioUsuarios } from "../ports/out/repositorio-usuarios"
import type { VerificadorPassword } from "../ports/out/verificador-password"
import {
  MAX_LONGITUD_PASSWORD,
  type CredencialesInicioSesion,
} from "./esquema-credenciales"

export type { CredencialesInicioSesion } from "./esquema-credenciales"

export type MotivoFalloInicioSesion =
  | "credenciales_invalidas"
  | "usuario_inactivo"
  | "sin_roles"
  | "demasiados_intentos"

export type ResultadoInicioSesion =
  | { ok: true; token: string; usuario: UsuarioSesion }
  | { ok: false; motivo: MotivoFalloInicioSesion }

export interface DependenciasIniciarSesion {
  repositorioUsuarios: RepositorioUsuarios
  verificadorPassword: VerificadorPassword
  firmadorJwt: FirmadorJwt
  ahora?: () => Date
}

export function mensajeErrorInicioSesion(
  motivo: MotivoFalloInicioSesion,
): string {
  switch (motivo) {
    case "credenciales_invalidas":
      return "Correo o contraseña incorrectos."
    case "usuario_inactivo":
      return "Tu cuenta está inactiva. Contacta al administrador."
    case "sin_roles":
      return "Tu cuenta no tiene roles asignados para acceder al backoffice."
    case "demasiados_intentos":
      return "Demasiados intentos de inicio de sesión. Inténtalo de nuevo más tarde."
  }
}

/**
 * Caso de uso de inicio de sesión.
 * Correo inexistente y contraseña incorrecta devuelven el mismo motivo para
 * no revelar si el correo está registrado.
 */
export async function iniciarSesion(
  credenciales: CredencialesInicioSesion,
  dependencias: DependenciasIniciarSesion,
): Promise<ResultadoInicioSesion> {
  const { repositorioUsuarios, verificadorPassword, firmadorJwt } = dependencias
  const ahora = dependencias.ahora ?? (() => new Date())

  if (credenciales.password.length > MAX_LONGITUD_PASSWORD) {
    return { ok: false, motivo: "credenciales_invalidas" }
  }

  const email = normalizarEmail(credenciales.email)
  const usuario = await repositorioUsuarios.buscarPorEmail(email)
  if (!usuario) {
    await verificadorPassword.verificarSenuelo(credenciales.password)
    return { ok: false, motivo: "credenciales_invalidas" }
  }

  const passwordValida = await verificadorPassword.verificar(
    usuario.passwordHash,
    credenciales.password,
  )
  if (!passwordValida) {
    return { ok: false, motivo: "credenciales_invalidas" }
  }

  if (!usuario.isActive) {
    return { ok: false, motivo: "usuario_inactivo" }
  }

  if (usuario.roles.length === 0) {
    return { ok: false, motivo: "sin_roles" }
  }

  const sesion = aUsuarioSesion(usuario)
  const token = await firmadorJwt.firmar(sesion)
  await repositorioUsuarios.actualizarUltimoAcceso(usuario.id, ahora())

  return { ok: true, token, usuario: sesion }
}
