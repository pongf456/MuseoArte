import {
  LimitadorEnMemoria,
  type EstadoLimite,
  type ReglaLimite,
} from "./limitador"

export const REGLA_LOGIN_POR_IP: ReglaLimite = {
  limite: 10,
  ventanaMs: 15 * 60_000,
  bloqueoMs: 15 * 60_000,
}

export const REGLA_LOGIN_POR_CORREO: ReglaLimite = {
  limite: 5,
  ventanaMs: 15 * 60_000,
  bloqueoMs: 15 * 60_000,
}

// Uso exclusivo de servidor (Server Actions). En memoria: se reinicia con el proceso.
const limitador = new LimitadorEnMemoria()

function claveIp(ip: string): string {
  return `login:ip:${ip}`
}

function claveCorreo(email: string): string {
  return `login:correo:${email}`
}

export function comprobarLimiteLogin(
  ip: string,
  email: string | null = null,
): EstadoLimite {
  const porIp = limitador.comprobar(claveIp(ip), REGLA_LOGIN_POR_IP)
  if (!porIp.permitido || !email) return porIp
  return limitador.comprobar(claveCorreo(email), REGLA_LOGIN_POR_CORREO)
}

export function registrarFalloLogin(
  ip: string,
  email: string | null = null,
): EstadoLimite {
  const porIp = limitador.registrarFallo(claveIp(ip), REGLA_LOGIN_POR_IP)
  if (!email) return porIp
  const porCorreo = limitador.registrarFallo(
    claveCorreo(email),
    REGLA_LOGIN_POR_CORREO,
  )
  return porIp.permitido ? porCorreo : porIp
}

export function limpiarIntentosLogin(ip: string, email: string): void {
  limitador.limpiar(claveIp(ip))
  limitador.limpiar(claveCorreo(email))
}
