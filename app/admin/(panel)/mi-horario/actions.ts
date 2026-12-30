"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import { seleccionarBloquesTrabajo } from "@/modules/guias"
import type { ResultadoSeleccionBloquesTrabajoUI } from "@/components/admin/mi-horario/tipos"

// El guide_id se deriva siempre de la sesión; se ignora cualquier id del payload.
export async function seleccionarBloquesTrabajoAction(
  datos: unknown,
): Promise<ResultadoSeleccionBloquesTrabajoUI> {
  let sesion
  try {
    sesion = await requerirRol("guide")
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        ok: false,
        codigo: "sin_permiso",
        mensaje:
          error.motivo === "sin_sesion"
            ? "Inicia sesión para seleccionar tu horario."
            : "No tienes permiso para seleccionar tu horario.",
      }
    }
    throw error
  }

  try {
    const resultado = await seleccionarBloquesTrabajo(sesion.id, datos)
    if (resultado.ok) {
      revalidatePath("/admin/mi-horario")
    }
    return resultado
  } catch (error) {
    console.error("Error al seleccionar bloques de trabajo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudieron seleccionar los bloques. Inténtalo de nuevo.",
    }
  }
}
