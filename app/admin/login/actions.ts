"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import {
  guardarSesion,
  iniciarSesionConCredenciales,
} from "@/modules/identidad"
import {
  esquemaCredencialesInicioSesion,
  mensajeErrorInicioSesion,
} from "@/modules/identidad/application"
import { normalizarEmail } from "@/modules/identidad/domain/usuario"
import { obtenerIpCliente } from "@/lib/seguridad/ip-cliente"
import {
  comprobarLimiteLogin,
  limpiarIntentosLogin,
  registrarFalloLogin,
} from "@/lib/seguridad/limitador-login"

export type EstadoInicioSesion = { error: string }

function respuestaBloqueado(): EstadoInicioSesion {
  console.warn(
    "[seguridad] Inicio de sesión bloqueado por límite de intentos",
  )
  return { error: mensajeErrorInicioSesion("demasiados_intentos") }
}

export async function iniciarSesionAction(
  datos: unknown,
): Promise<EstadoInicioSesion> {
  const ip = obtenerIpCliente(await headers())

  const limiteIp = comprobarLimiteLogin(ip)
  if (!limiteIp.permitido) return respuestaBloqueado()

  const parseo = esquemaCredencialesInicioSesion.safeParse(datos)
  if (!parseo.success) {
    const estado = registrarFalloLogin(ip)
    if (!estado.permitido) {
      console.warn(
        "[seguridad] Límite de intentos de inicio de sesión alcanzado",
      )
    }
    return { error: "Revisa el correo y la contraseña ingresados." }
  }

  const email = normalizarEmail(parseo.data.email)
  const limiteCorreo = comprobarLimiteLogin(ip, email)
  if (!limiteCorreo.permitido) return respuestaBloqueado()

  try {
    const resultado = await iniciarSesionConCredenciales(parseo.data)
    if (!resultado.ok) {
      console.warn(
        "[seguridad] Intento de inicio de sesión fallido:",
        resultado.motivo,
      )
      const estado = registrarFalloLogin(ip, email)
      if (!estado.permitido) {
        console.warn(
          "[seguridad] Límite de intentos de inicio de sesión alcanzado",
        )
      }
      return { error: mensajeErrorInicioSesion(resultado.motivo) }
    }
    limpiarIntentosLogin(ip, email)
    await guardarSesion(resultado.token)
  } catch (error) {
    console.error("Error al iniciar sesión:", error)
    return { error: "No se pudo iniciar sesión. Inténtalo de nuevo." }
  }

  redirect("/admin")
}
