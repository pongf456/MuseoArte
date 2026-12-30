"use server"

import { redirect } from "next/navigation"
import {
  guardarSesion,
  iniciarSesionConCredenciales,
  mensajeErrorInicioSesion,
} from "@/modules/identidad"
import { esquemaCredencialesInicioSesion } from "@/modules/identidad/application"

export type EstadoInicioSesion = { error: string }

export async function iniciarSesionAction(
  datos: unknown,
): Promise<EstadoInicioSesion> {
  const parseo = esquemaCredencialesInicioSesion.safeParse(datos)
  if (!parseo.success) {
    return { error: "Revisa el correo y la contraseña ingresados." }
  }

  try {
    const resultado = await iniciarSesionConCredenciales(parseo.data)
    if (!resultado.ok) {
      return { error: mensajeErrorInicioSesion(resultado.motivo) }
    }
    await guardarSesion(resultado.token)
  } catch (error) {
    console.error("Error al iniciar sesión:", error)
    return { error: "No se pudo iniciar sesión. Inténtalo de nuevo." }
  }

  redirect("/admin")
}
