"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import { asignarIdiomasGuia, registrarGuia } from "@/modules/guias"
import type {
  ResultadoAsignacionIdiomasUI,
  ResultadoRegistroGuiaUI,
} from "@/components/admin/guias/tipos"

type RespuestaSinPermiso = {
  ok: false
  codigo: "sin_permiso"
  mensaje: string
}

// Las acciones son alcanzables por POST directo: revalidar el rol en cada una.
async function comprobarOperador(): Promise<RespuestaSinPermiso | null> {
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
            ? "Inicia sesión para gestionar guías."
            : "No tienes permiso para gestionar guías.",
      }
    }
    throw error
  }
}

export async function registrarGuiaAction(
  datos: unknown,
): Promise<ResultadoRegistroGuiaUI> {
  const denegado = await comprobarOperador()
  if (denegado) return denegado

  try {
    const resultado = await registrarGuia(datos)
    if (resultado.ok) {
      revalidatePath("/admin/guias")
    }
    return resultado
  } catch (error) {
    console.error("Error al registrar guía", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar el guía. Inténtalo de nuevo.",
    }
  }
}

export async function asignarIdiomasGuiaAction(
  datos: unknown,
): Promise<ResultadoAsignacionIdiomasUI> {
  const denegado = await comprobarOperador()
  if (denegado) return denegado

  try {
    const resultado = await asignarIdiomasGuia(datos)
    if (resultado.ok) {
      revalidatePath("/admin/guias")
    }
    return resultado
  } catch (error) {
    console.error("Error al asignar idiomas al guía", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudieron asignar los idiomas. Inténtalo de nuevo.",
    }
  }
}
