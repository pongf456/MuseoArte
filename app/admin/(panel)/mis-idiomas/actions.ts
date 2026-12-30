"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import { agregarIdiomaGuia, eliminarIdiomaGuia } from "@/modules/guias"
import type {
  ResultadoAgregarIdiomaUI,
  ResultadoEliminarIdiomaUI,
} from "@/components/admin/mis-idiomas/tipos"

type RespuestaSinPermiso = {
  ok: false
  codigo: "sin_permiso"
  mensaje: string
}

type AccesoGuia = { sesionId: number } | RespuestaSinPermiso

// El guide_id se deriva siempre de la sesión; se ignora cualquier id del payload.
async function comprobarGuia(): Promise<AccesoGuia> {
  try {
    const sesion = await requerirRol("guide")
    return { sesionId: sesion.id }
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        ok: false,
        codigo: "sin_permiso",
        mensaje:
          error.motivo === "sin_sesion"
            ? "Inicia sesión para gestionar tus idiomas."
            : "No tienes permiso para gestionar tus idiomas.",
      }
    }
    throw error
  }
}

export async function agregarIdiomaAction(
  datos: unknown,
): Promise<ResultadoAgregarIdiomaUI> {
  const acceso = await comprobarGuia()
  if ("codigo" in acceso) return acceso

  try {
    const resultado = await agregarIdiomaGuia(acceso.sesionId, datos)
    if (resultado.ok) revalidatePath("/admin/mis-idiomas")
    return resultado
  } catch (error) {
    console.error("Error al agregar idioma de trabajo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo agregar el idioma. Inténtalo de nuevo.",
    }
  }
}

export async function eliminarIdiomaAction(
  datos: unknown,
): Promise<ResultadoEliminarIdiomaUI> {
  const acceso = await comprobarGuia()
  if ("codigo" in acceso) return acceso

  try {
    const resultado = await eliminarIdiomaGuia(acceso.sesionId, datos)
    if (resultado.ok) revalidatePath("/admin/mis-idiomas")
    return resultado
  } catch (error) {
    console.error("Error al eliminar idioma de trabajo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo eliminar el idioma. Inténtalo de nuevo.",
    }
  }
}
