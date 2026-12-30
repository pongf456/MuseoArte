"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import {
  actualizarUbicacion,
  eliminarUbicacion,
  registrarUbicacion,
} from "@/modules/inventario"
import type {
  ResultadoActualizarUbicacionUI,
  ResultadoEliminarUbicacionUI,
  ResultadoRegistroUbicacionUI,
} from "@/components/admin/ubicaciones/tipos"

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
            ? "Inicia sesión para gestionar las ubicaciones."
            : "No tienes permiso para gestionar las ubicaciones.",
      }
    }
    throw error
  }
}

export async function registrarUbicacionAction(
  datos: unknown,
): Promise<ResultadoRegistroUbicacionUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await registrarUbicacion(datos)
    if (resultado.ok) revalidatePath("/admin/ubicaciones")
    return resultado
  } catch (error) {
    console.error("Error al registrar ubicación", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar la ubicación. Inténtalo de nuevo.",
    }
  }
}

export async function actualizarUbicacionAction(
  datos: unknown,
): Promise<ResultadoActualizarUbicacionUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await actualizarUbicacion(datos)
    if (resultado.ok) revalidatePath("/admin/ubicaciones")
    return resultado
  } catch (error) {
    console.error("Error al actualizar ubicación", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo actualizar la ubicación. Inténtalo de nuevo.",
    }
  }
}

export async function eliminarUbicacionAction(
  id: unknown,
): Promise<ResultadoEliminarUbicacionUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await eliminarUbicacion({ id })
    if (resultado.ok) revalidatePath("/admin/ubicaciones")
    return resultado
  } catch (error) {
    console.error("Error al eliminar ubicación", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo eliminar la ubicación. Inténtalo de nuevo.",
    }
  }
}
