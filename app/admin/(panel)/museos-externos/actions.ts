"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import {
  actualizarMuseoExterno,
  eliminarMuseoExterno,
  registrarMuseoExterno,
} from "@/modules/convenios"
import type {
  ResultadoActualizarMuseoExternoUI,
  ResultadoEliminarMuseoExternoUI,
  ResultadoRegistroMuseoExternoUI,
} from "@/components/admin/museos-externos/tipos"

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
            ? "Inicia sesión para gestionar los museos externos."
            : "No tienes permiso para gestionar los museos externos.",
      }
    }
    throw error
  }
}

export async function registrarMuseoExternoAction(
  datos: unknown,
): Promise<ResultadoRegistroMuseoExternoUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await registrarMuseoExterno(datos)
    if (resultado.ok) {
      revalidatePath("/admin/museos-externos")
    }
    return resultado
  } catch (error) {
    console.error("Error al registrar museo externo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo registrar el museo externo. Inténtalo de nuevo.",
    }
  }
}

export async function actualizarMuseoExternoAction(
  datos: unknown,
): Promise<ResultadoActualizarMuseoExternoUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await actualizarMuseoExterno(datos)
    if (resultado.ok) {
      revalidatePath("/admin/museos-externos")
    }
    return resultado
  } catch (error) {
    console.error("Error al actualizar museo externo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo actualizar el museo externo. Inténtalo de nuevo.",
    }
  }
}

export async function eliminarMuseoExternoAction(
  id: unknown,
): Promise<ResultadoEliminarMuseoExternoUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await eliminarMuseoExterno({ id })
    if (resultado.ok) {
      revalidatePath("/admin/museos-externos")
    }
    return resultado
  } catch (error) {
    console.error("Error al eliminar museo externo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje: "No se pudo eliminar el museo externo. Inténtalo de nuevo.",
    }
  }
}
