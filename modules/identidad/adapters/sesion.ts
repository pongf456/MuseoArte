import {
  iniciarSesion,
  type CredencialesInicioSesion,
  type ResultadoInicioSesion,
} from "../application/iniciar-sesion"
import { revalidarSesion } from "../application/revalidar-sesion"
import type { UsuarioSesion } from "../domain/usuario"
import type { RepositorioUsuarios } from "../ports/out/repositorio-usuarios"
import type { VerificadorPassword } from "../ports/out/verificador-password"
import { CookieSesionNext } from "./cookie-sesion-next"
import { RepositorioUsuariosDrizzle } from "./repositorio-usuarios-drizzle"
import {
  firmarTokenSesion,
  revocarTokenSesion,
  verificarTokenSesion,
} from "./token-sesion"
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
  try {
    const token = await cookieSesion.leer()
    if (token) await revocarTokenSesion(token)
  } catch (error) {
    console.error("No se pudo revocar la sesión en el servidor:", error)
  }
  await cookieSesion.eliminar()
}

/** Lee la cookie, verifica el JWT y revalida usuario activo y roles en BD. */
export async function obtenerSesionActual(): Promise<UsuarioSesion | null> {
  const token = await cookieSesion.leer()
  if (!token) return null

  let sesion: UsuarioSesion | null
  try {
    sesion = await verificarTokenSesion(token)
  } catch {
    return null
  }
  if (!sesion) return null

  try {
    return await revalidarSesion(sesion.id, { repositorioUsuarios })
  } catch (error) {
    console.error("No se pudo revalidar la sesión contra la base de datos:", error)
    return null
  }
}
