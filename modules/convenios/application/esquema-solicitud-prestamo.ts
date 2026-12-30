import { z } from "zod"
import {
  MENSAJE_EXPOSICION_PRESTAMO_REQUERIDA,
  MENSAJE_FECHA_FIN_PRESTAMO_REQUERIDA,
  MENSAJE_FECHA_INICIO_PRESTAMO_REQUERIDA,
  MENSAJE_FECHA_PRESTAMO_INVALIDA,
  MENSAJE_MUSEO_PRESTAMO_REQUERIDO,
  MENSAJE_PRESTAMO_OBRAS_DUPLICADAS,
  MENSAJE_PRESTAMO_OBRAS_INVALIDAS,
  MENSAJE_PRESTAMO_SIN_OBRAS,
  MENSAJE_RANGO_FECHAS_PRESTAMO,
  esFechaPrestamoValida,
  esRangoFechasPrestamoValido,
} from "../domain/prestamo"
import type { ErroresValidacionSolicitudPrestamo } from "./dto"

const idPositivo = (mensaje: string) =>
  z
    .number({ error: mensaje })
    .int(mensaje)
    .positive(mensaje)

// Validación de frontera compartida entre formulario y casos de uso.
export const esquemaSolicitudPrestamo = z
  .object({
    externalMuseumId: idPositivo(MENSAJE_MUSEO_PRESTAMO_REQUERIDO),
    exhibitionId: idPositivo(MENSAJE_EXPOSICION_PRESTAMO_REQUERIDA),
    startDate: z
      .string({ error: MENSAJE_FECHA_INICIO_PRESTAMO_REQUERIDA })
      .trim()
      .min(1, MENSAJE_FECHA_INICIO_PRESTAMO_REQUERIDA)
      .refine(esFechaPrestamoValida, MENSAJE_FECHA_PRESTAMO_INVALIDA),
    endDate: z
      .string({ error: MENSAJE_FECHA_FIN_PRESTAMO_REQUERIDA })
      .trim()
      .min(1, MENSAJE_FECHA_FIN_PRESTAMO_REQUERIDA)
      .refine(esFechaPrestamoValida, MENSAJE_FECHA_PRESTAMO_INVALIDA),
    artworkIds: z
      .array(
        z
          .number({ error: MENSAJE_PRESTAMO_OBRAS_INVALIDAS })
          .int(MENSAJE_PRESTAMO_OBRAS_INVALIDAS)
          .positive(MENSAJE_PRESTAMO_OBRAS_INVALIDAS),
        { error: MENSAJE_PRESTAMO_OBRAS_INVALIDAS },
      )
      .min(1, MENSAJE_PRESTAMO_SIN_OBRAS),
  })
  .superRefine((datos, contexto) => {
    if (
      esFechaPrestamoValida(datos.startDate) &&
      esFechaPrestamoValida(datos.endDate) &&
      !esRangoFechasPrestamoValido(datos.startDate, datos.endDate)
    ) {
      contexto.addIssue({
        code: "custom",
        path: ["endDate"],
        message: MENSAJE_RANGO_FECHAS_PRESTAMO,
      })
    }

    if (new Set(datos.artworkIds).size !== datos.artworkIds.length) {
      contexto.addIssue({
        code: "custom",
        path: ["artworkIds"],
        message: MENSAJE_PRESTAMO_OBRAS_DUPLICADAS,
      })
    }
  })

export type DatosSolicitudPrestamoFormulario = z.infer<
  typeof esquemaSolicitudPrestamo
>

const CAMPOS_VALIDACION: readonly (keyof ErroresValidacionSolicitudPrestamo)[] =
  [
    "externalMuseumId",
    "exhibitionId",
    "startDate",
    "endDate",
    "artworkIds",
  ]

export function erroresValidacionSolicitudPrestamo(
  error: z.ZodError,
): ErroresValidacionSolicitudPrestamo {
  const errores: ErroresValidacionSolicitudPrestamo = {}
  for (const issue of error.issues) {
    const campo = issue.path[0]
    if (typeof campo !== "string") continue
    if (!CAMPOS_VALIDACION.includes(campo as keyof ErroresValidacionSolicitudPrestamo)) {
      continue
    }
    const clave = campo as keyof ErroresValidacionSolicitudPrestamo
    if (!errores[clave]) errores[clave] = issue.message
  }
  return errores
}
