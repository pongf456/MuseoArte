"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import { registrarHorario } from "@/modules/guias"
import type { ResultadoRegistroHorarioUI } from "@/components/admin/horarios/tipos"

export async function registrarHorarioAction(
  datos: unknown,
): Promise<ResultadoRegistroHorarioUI> {
  try {
    await requerirRol("operator")
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        ok: false,
        codigo: "sin_permiso",
        mensaje:
          error.motivo === "sin_sesion"
            ? "Inicia sesión para gestionar horarios."
            : "No tienes permiso para gestionar horarios.",
      }
    }
    throw error
  }

  try {
    const resultado = await registrarHorario(datos)
    if (resultado.ok) {
      revalidatePath("/admin/horarios")
    }
    return resultado
  } catch (error) {
    console.error("Error al registrar horario", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar el horario. Inténtalo de nuevo.",
    }
  }
}
