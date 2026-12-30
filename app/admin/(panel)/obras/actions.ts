"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import {
  actualizarObra,
  eliminarObra,
  registrarObra,
  reubicarObra,
} from "@/modules/inventario"
import { registrarTransitoItemPrestamo } from "@/modules/convenios"
import type {
  ResultadoActualizarObraUI,
  ResultadoEliminarObraUI,
  ResultadoRegistrarTransitoObraUI,
  ResultadoRegistroObraUI,
  ResultadoReubicarObraUI,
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

export async function actualizarObraAction(
  datos: unknown,
): Promise<ResultadoActualizarObraUI> {
  const denegado = await comprobarEncargado()
  if (denegado) return denegado

  try {
    const resultado = await actualizarObra(datos)
    if (resultado.ok) {
      revalidatePath("/admin/obras")
      revalidatePath(`/admin/obras/${resultado.obra.id}`)
    }
    return resultado
  } catch (error) {
    console.error("Error al actualizar obra", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo actualizar la obra. Inténtalo de nuevo.",
    }
  }
}

export async function eliminarObraAction(
  id: unknown,
): Promise<ResultadoEliminarObraUI> {
  const denegado = await comprobarEncargado()
  if (denegado) return denegado

  try {
    const resultado = await eliminarObra({ id })
    if (resultado.ok) {
      revalidatePath("/admin/obras")
      revalidatePath(`/admin/obras/${resultado.id}`)
      revalidatePath("/admin/exposiciones")
      for (const exposicionId of resultado.exposicionIds) {
        revalidatePath(`/admin/exposiciones/${exposicionId}`)
        revalidatePath(`/exposiciones/${exposicionId}`)
      }
      return { ok: true, id: resultado.id }
    }
    return resultado
  } catch (error) {
    console.error("Error al eliminar obra", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo eliminar la obra. Inténtalo de nuevo.",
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

export async function reubicarObraAction(
  datos: unknown,
): Promise<ResultadoReubicarObraUI> {
  const denegado = await comprobarEncargado()
  if (denegado) return denegado

  try {
    const resultado = await reubicarObra(datos)
    if (resultado.ok) {
      revalidatePath("/admin/obras")
      revalidatePath(`/admin/obras/${resultado.obra.id}`)
      revalidatePath("/admin/obras/reubicar")
      revalidatePath("/admin/ubicaciones")
      revalidatePath("/admin/exposiciones")
      revalidatePath("/admin/(panel)/exposiciones/[id]", "page")
    }
    return resultado
  } catch (error) {
    console.error("Error al reubicar obra", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo reubicar la obra. Inténtalo de nuevo.",
    }
  }
}
