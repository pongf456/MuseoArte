import { SignJWT, jwtVerify } from "jose"
import { z } from "zod"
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
})

export function obtenerSecretoSesion(): Uint8Array {
  const secreto = process.env[VARIABLE_ENTORNO_SECRETO_SESION]
  if (!secreto || secreto.trim().length === 0) {
    throw new Error(
      `Falta la variable de entorno ${VARIABLE_ENTORNO_SECRETO_SESION}: no se puede firmar ni verificar la sesión`,
    )
  }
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
