"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import { registrarObra } from "@/modules/inventario"
import { registrarTransitoItemPrestamo } from "@/modules/convenios"
import type {
  ResultadoRegistrarTransitoObraUI,
  ResultadoRegistroObraUI,
} from "@/components/admin/obras/tipos"

type RespuestaSinPermiso = {
  ok: false
  codigo: "sin_permiso"
  mensaje: string
}

// Las acciones son alcanzables por POST directo: revalidar el rol en cada una.
async function comprobarEncargado(): Promise<RespuestaSinPermiso | null> {
  try {
    await requerirRol("inventory_manager")
    return null
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        ok: false,
        codigo: "sin_permiso",
        mensaje:
          error.motivo === "sin_sesion"
            ? "Inicia sesión para gestionar el inventario de obras."
            : "No tienes permiso para gestionar el inventario de obras.",
      }
    }
    throw error
  }
}

export async function registrarObraAction(
  datos: unknown,
): Promise<ResultadoRegistroObraUI> {
  const denegado = await comprobarEncargado()
  if (denegado) return denegado

  try {
    const resultado = await registrarObra(datos)
    if (resultado.ok) {
      revalidatePath("/admin/obras")
      revalidatePath(`/admin/obras/${resultado.obra.id}`)
    }
    return resultado
  } catch (error) {
    console.error("Error al registrar obra", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar la obra. Inténtalo de nuevo.",
    }
  }
}

export async function registrarTransitoItemAction(
  datos: unknown,
): Promise<ResultadoRegistrarTransitoObraUI> {
  const denegado = await comprobarEncargado()
  if (denegado) return denegado

  try {
    const resultado = await registrarTransitoItemPrestamo(datos)
    if (resultado.ok) {
      revalidatePath("/admin/obras")
      revalidatePath(`/admin/obras/${resultado.artworkId}`)
    }
    return resultado
  } catch (error) {
    console.error("Error al registrar tránsito de ítem de préstamo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo registrar el tránsito del ítem de préstamo. Inténtalo de nuevo.",
    }
  }
}
