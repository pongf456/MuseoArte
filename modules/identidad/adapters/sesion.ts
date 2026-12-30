import {
  iniciarSesion,
  type CredencialesInicioSesion,
  type ResultadoInicioSesion,
} from "../application/iniciar-sesion"
import type { UsuarioSesion } from "../domain/usuario"
import type { RepositorioUsuarios } from "../ports/out/repositorio-usuarios"
import type { VerificadorPassword } from "../ports/out/verificador-password"
import { CookieSesionNext } from "./cookie-sesion-next"
import { RepositorioUsuariosDrizzle } from "./repositorio-usuarios-drizzle"
import { firmarTokenSesion, verificarTokenSesion } from "./token-sesion"
import { VerificadorPasswordArgon2 } from "./verificador-password-argon2"

// Composición de adaptadores reales para el servidor.
const repositorioUsuarios: RepositorioUsuarios = new RepositorioUsuariosDrizzle()
const verificadorPassword: VerificadorPassword =
  new VerificadorPasswordArgon2()
const cookieSesion = new CookieSesionNext()

export function iniciarSesionConCredenciales(
  credenciales: CredencialesInicioSesion,
): Promise<ResultadoInicioSesion> {
  return iniciarSesion(credenciales, {
    repositorioUsuarios,
    verificadorPassword,
    firmadorJwt: { firmar: firmarTokenSesion },
  })
}

export async function guardarSesion(token: string): Promise<void> {
  await cookieSesion.escribir(token)
}

export async function cerrarSesion(): Promise<void> {
  await cookieSesion.eliminar()
}

/** Lee la cookie de sesión y devuelve el usuario verificado, o null. */
export async function obtenerSesionActual(): Promise<UsuarioSesion | null> {
  const token = await cookieSesion.leer()
  if (!token) return null
  try {
    return await verificarTokenSesion(token)
  } catch {
    return null
  }
}
