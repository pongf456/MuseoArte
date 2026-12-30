"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import {
  actualizarExposicion,
  asignarObrasExposicion,
  desasignarObraExposicion,
  eliminarExposicion,
  registrarExposicion,
} from "@/modules/catalogo"
import type {
  ResultadoActualizarExposicionUI,
  ResultadoAsignarObrasUI,
  ResultadoDesasignarObraUI,
  ResultadoEliminarExposicionUI,
  ResultadoRegistroExposicionUI,
} from "@/components/admin/exposiciones/tipos"

type RespuestaSinPermiso = {
  ok: false
  codigo: "sin_permiso"
  mensaje: string
}

// Las acciones son alcanzables por POST directo: revalidar el rol en cada una.
async function comprobarCurador(): Promise<RespuestaSinPermiso | null> {
  try {
    await requerirRol("curator")
    return null
  } catch (error) {
    if (error instanceof ErrorAutorizacion) {
      return {
        ok: false,
        codigo: "sin_permiso",
        mensaje:
          error.motivo === "sin_sesion"
            ? "Inicia sesión para gestionar las exposiciones."
            : "No tienes permiso para gestionar las exposiciones.",
      }
    }
    throw error
  }
}

export async function registrarExposicionAction(
  datos: unknown,
): Promise<ResultadoRegistroExposicionUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await registrarExposicion(datos)
    if (resultado.ok) revalidatePath("/admin/exposiciones")
    return resultado
  } catch (error) {
    console.error("Error al registrar exposición", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar la exposición. Inténtalo de nuevo.",
    }
  }
}

export async function actualizarExposicionAction(
  datos: unknown,
): Promise<ResultadoActualizarExposicionUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await actualizarExposicion(datos)
    if (resultado.ok) revalidatePath("/admin/exposiciones")
    return resultado
  } catch (error) {
    console.error("Error al actualizar exposición", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo actualizar la exposición. Inténtalo de nuevo.",
    }
  }
}

export async function eliminarExposicionAction(
  id: unknown,
): Promise<ResultadoEliminarExposicionUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await eliminarExposicion({ id })
    if (resultado.ok) revalidatePath("/admin/exposiciones")
    return resultado
  } catch (error) {
    console.error("Error al eliminar exposición", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo cancelar la exposición. Inténtalo de nuevo.",
    }
  }
}

export async function asignarObrasExposicionAction(
  datos: unknown,
): Promise<ResultadoAsignarObrasUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await asignarObrasExposicion(datos)
    if (resultado.ok) {
      revalidatePath(`/admin/exposiciones/${resultado.exhibitionId}`)
      revalidatePath(`/exposiciones/${resultado.exhibitionId}`)
      revalidatePath("/admin/exposiciones")
    }
    return resultado
  } catch (error) {
    console.error("Error al asignar obras a la exposición", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudieron asignar las obras. Inténtalo de nuevo.",
    }
  }
}

export async function desasignarObraExposicionAction(
  datos: unknown,
): Promise<ResultadoDesasignarObraUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await desasignarObraExposicion(datos)
    if (resultado.ok) {
      revalidatePath(`/admin/exposiciones/${resultado.exhibitionId}`)
      revalidatePath(`/exposiciones/${resultado.exhibitionId}`)
      revalidatePath("/admin/exposiciones")
    }
    return resultado
  } catch (error) {
    console.error("Error al desasociar obra de la exposición", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo desasociar la obra. Inténtalo de nuevo.",
    }
  }
}
