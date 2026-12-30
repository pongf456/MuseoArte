"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import { programarVisitaGuiada } from "@/modules/guias"
import type { ResultadoProgramarVisitaGuiadaUI } from "@/components/admin/visitas-guiadas/tipos"

// Las acciones son alcanzables por POST directo: revalidar el rol en cada una.
async function comprobarOperador(): Promise<
  | { ok: false; codigo: "sin_permiso"; mensaje: string }
  | null
> {
  try {
    await requerirRol("operator")
    return null
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        ok: false,
        codigo: "sin_permiso",
        mensaje:
          error.motivo === "sin_sesion"
            ? "Inicia sesión para programar visitas guiadas."
            : "No tienes permiso para programar visitas guiadas.",
      }
    }
    throw error
  }
}

export async function programarVisitaGuiadaAction(
  datos: unknown,
): Promise<ResultadoProgramarVisitaGuiadaUI> {
  const denegado = await comprobarOperador()
  if (denegado) return denegado

  try {
    const resultado = await programarVisitaGuiada(datos)
    if (resultado.ok) {
      revalidatePath("/admin/visitas-guiadas")
    }
    return resultado
  } catch (error) {
    console.error("Error al programar visita guiada", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo programar la visita guiada. Inténtalo de nuevo.",
    }
  }
}
