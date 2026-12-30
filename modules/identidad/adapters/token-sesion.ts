import { SignJWT, jwtVerify } from "jose"
import { z } from "zod"
import { validarSecreto } from "../../../lib/seguridad/secretos"
import {
  ROLES_SISTEMA,
  type UsuarioSesion,
} from "../domain/usuario"

// Uso exclusivo de servidor: lee SESSION_SECRET y firma tokens con jose.
export const VARIABLE_ENTORNO_SECRETO_SESION = "SESSION_SECRET"
export const NOMBRE_COOKIE_SESION = "museoarte_sesion"
export const DURACION_SESION_SEGUNDOS = 8 * 60 * 60

const EMISOR = "museoarte"
const AUDIENCIA = "museoarte-backoffice"

const esquemaPayload = z.object({
  sub: z.string().regex(/^\d+$/),
  email: z.string().email(),
  fullName: z.string().min(1),
  roles: z.array(z.enum(ROLES_SISTEMA)).min(1),
  jti: z.string().min(1),
})

// shortcut: revocación en memoria (no sobrevive reinicio ni se comparte entre
// instancias); migrar a tabla/Redis si se escala a más de una instancia.
const CLAVE_REVOCADOS = "__museoarte_tokens_revocados__"

type GlobalConRevocados = typeof globalThis & {
  [CLAVE_REVOCADOS]?: Map<string, number>
}

function obtenerRevocados(): Map<string, number> {
  const global = globalThis as GlobalConRevocados
  if (!global[CLAVE_REVOCADOS]) {
    global[CLAVE_REVOCADOS] = new Map()
  }
  return global[CLAVE_REVOCADOS]
}

function limpiarRevocados(revocados: Map<string, number>, ahoraMs: number): void {
  for (const [jti, expiraMs] of revocados) {
    if (expiraMs <= ahoraMs) revocados.delete(jti)
  }
}

function estaRevocado(jti: string): boolean {
  const revocados = obtenerRevocados()
  const expiraMs = revocados.get(jti)
  if (expiraMs === undefined) return false
  if (expiraMs <= Date.now()) {
    revocados.delete(jti)
    return false
  }
  return true
}

export function obtenerSecretoSesion(): Uint8Array {
  const secreto = validarSecreto(
    process.env[VARIABLE_ENTORNO_SECRETO_SESION],
    VARIABLE_ENTORNO_SECRETO_SESION,
  )
  return new TextEncoder().encode(secreto)
}

export function validarSecretoSesion(): void {
  obtenerSecretoSesion()
}

export async function firmarTokenSesion(
  usuario: UsuarioSesion,
): Promise<string> {
  const secreto = obtenerSecretoSesion()
  return new SignJWT({
    email: usuario.email,
    fullName: usuario.fullName,
    roles: usuario.roles,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(usuario.id))
    .setJti(crypto.randomUUID())
    .setIssuer(EMISOR)
    .setAudience(AUDIENCIA)
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SESION_SEGUNDOS}s`)
    .sign(secreto)
}

export async function verificarTokenSesion(
  token: string,
): Promise<UsuarioSesion | null> {
  const secreto = obtenerSecretoSesion()
  try {
    const { payload } = await jwtVerify(token, secreto, {
      issuer: EMISOR,
      audience: AUDIENCIA,
    })
    const datos = esquemaPayload.parse(payload)
    if (estaRevocado(datos.jti)) return null
    return {
      id: Number(datos.sub),
      email: datos.email,
      fullName: datos.fullName,
      roles: datos.roles,
    }
  } catch {
    return null
  }
}

export async function revocarTokenSesion(token: string): Promise<void> {
  try {
    const { payload } = await jwtVerify(token, obtenerSecretoSesion(), {
      issuer: EMISOR,
      audience: AUDIENCIA,
    })
    if (typeof payload.jti !== "string" || payload.jti.length === 0) return
    const expiraMs =
      typeof payload.exp === "number"
        ? payload.exp * 1000
        : Date.now() + DURACION_SESION_SEGUNDOS * 1000
    const revocados = obtenerRevocados()
    revocados.set(payload.jti, expiraMs)
    limpiarRevocados(revocados, Date.now())
  } catch {
    // Token inválido, expirado o secreto ausente: no hay nada que revocar.
  }
}
