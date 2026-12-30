"use server"

import { revalidatePath } from "next/cache"
import { ErrorAutorizacion, requerirRol } from "@/modules/identidad"
import {
  cerrarConvenio,
  formalizarConvenio,
  gestionarItemPrestamo,
  registrarRespuestaSolicitudPrestamo,
  solicitarPrestamo,
} from "@/modules/convenios"
import type {
  ResultadoCierrePrestamoUI,
  ResultadoFormalizacionPrestamoUI,
  ResultadoGestionItemPrestamoUI,
  ResultadoRespuestaPrestamoUI,
  ResultadoSolicitudPrestamoUI,
} from "@/components/admin/convenios/tipos"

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
            ? "Inicia sesión para gestionar los convenios de préstamo."
            : "No tienes permiso para gestionar los convenios de préstamo.",
      }
    }
    throw error
  }
}

export async function solicitarPrestamoAction(
  datos: unknown,
): Promise<ResultadoSolicitudPrestamoUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await solicitarPrestamo(datos)
    if (resultado.ok) {
      revalidatePath("/admin/convenios")
      revalidatePath(`/admin/convenios/${resultado.convenioId}`)
    }
    return resultado
  } catch (error) {
    console.error("Error al solicitar préstamo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo registrar la solicitud de préstamo. Inténtalo de nuevo.",
    }
  }
}

export async function registrarRespuestaSolicitudPrestamoAction(
  datos: unknown,
): Promise<ResultadoRespuestaPrestamoUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await registrarRespuestaSolicitudPrestamo(datos)
    if (resultado.ok) {
      revalidatePath("/admin/convenios")
      revalidatePath(`/admin/convenios/${resultado.convenioId}`)
      revalidatePath("/admin/obras")
    }
    return resultado
  } catch (error) {
    console.error("Error al registrar la respuesta del convenio", error)
    return {
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo registrar la respuesta del convenio. Inténtalo de nuevo.",
    }
  }
}

export async function formalizarConvenioAction(
  datos: unknown,
): Promise<ResultadoFormalizacionPrestamoUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await formalizarConvenio(datos)
    if (resultado.ok) {
      revalidatePath("/admin/convenios")
      revalidatePath(`/admin/convenios/${resultado.convenioId}`)
      revalidatePath("/admin/obras")
    }
    return resultado
  } catch (error) {
    console.error("Error al formalizar el convenio", error)
    return {
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo formalizar el convenio de préstamo. Inténtalo de nuevo.",
    }
  }
}

export async function gestionarItemPrestamoAction(
  datos: unknown,
): Promise<ResultadoGestionItemPrestamoUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await gestionarItemPrestamo(datos)
    if (resultado.ok) {
      revalidatePath("/admin/convenios")
      revalidatePath(`/admin/convenios/${resultado.loanAgreementId}`)
      revalidatePath("/admin/obras")
    }
    return resultado
  } catch (error) {
    console.error("Error al gestionar el ítem de préstamo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo actualizar el estado de la obra del préstamo. Inténtalo de nuevo.",
    }
  }
}

export async function cerrarConvenioAction(
  datos: unknown,
): Promise<ResultadoCierrePrestamoUI> {
  const denegado = await comprobarCurador()
  if (denegado) return denegado

  try {
    const resultado = await cerrarConvenio(datos)
    if (resultado.ok) {
      revalidatePath("/admin/convenios")
      revalidatePath(`/admin/convenios/${resultado.convenioId}`)
      revalidatePath("/admin/obras")
    }
    return resultado
  } catch (error) {
    console.error("Error al cerrar el convenio de préstamo", error)
    return {
      ok: false,
      codigo: "error",
      mensaje:
        "No se pudo cerrar el convenio de préstamo. Inténtalo de nuevo.",
    }
  }
}
