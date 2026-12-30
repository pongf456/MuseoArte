import { z } from "zod"
import {
  MAX_LONGITUD_TITULO_EXPOSICION,
  MENSAJE_FECHA_EXPOSICION_INVALIDA,
  MENSAJE_FECHA_FIN_REQUERIDA,
  MENSAJE_FECHA_INICIO_REQUERIDA,
  MENSAJE_FECHAS_PERMANENTE,
  MENSAJE_PRECIO_EXPOSICION_INVALIDO,
  MENSAJE_RANGO_FECHAS_EXPOSICION,
  MENSAJE_TIPO_EXPOSICION_INVALIDO,
  MENSAJE_TITULO_EXPOSICION_LARGO,
  MENSAJE_TITULO_EXPOSICION_REQUERIDO,
  TIPOS_EXPOSICION,
  esFechaISOValida,
  type DatosExposicion,
} from "../domain/exposicion"
import type { ErroresValidacionExposicion } from "./dto"

// Validación de frontera compartida entre formulario y casos de uso.
export const esquemaExposicion = z
  .object({
    title: z
      .string({ error: MENSAJE_TITULO_EXPOSICION_REQUERIDO })
      .trim()
      .min(1, MENSAJE_TITULO_EXPOSICION_REQUERIDO)
      .max(
        MAX_LONGITUD_TITULO_EXPOSICION,
        MENSAJE_TITULO_EXPOSICION_LARGO,
      ),
    type: z.enum(TIPOS_EXPOSICION, {
      error: MENSAJE_TIPO_EXPOSICION_INVALIDO,
    }),
    startDate: z.string().nullish(),
    endDate: z.string().nullish(),
    ticketPrice: z
      .number({ error: MENSAJE_PRECIO_EXPOSICION_INVALIDO })
      .finite(MENSAJE_PRECIO_EXPOSICION_INVALIDO)
      .min(0, MENSAJE_PRECIO_EXPOSICION_INVALIDO),
  })
  .superRefine((datos, contexto) => {
    const inicio = datos.startDate?.trim() ?? ""
    const fin = datos.endDate?.trim() ?? ""

    if (datos.type === "permanent") {
      if (inicio) {
        contexto.addIssue({
          code: "custom",
          path: ["startDate"],
          message: MENSAJE_FECHAS_PERMANENTE,
        })
      }
      if (fin) {
        contexto.addIssue({
          code: "custom",
          path: ["endDate"],
          message: MENSAJE_FECHAS_PERMANENTE,
        })
      }
      return
    }

    const inicioValido = esFechaISOValida(inicio)
    const finValido = esFechaISOValida(fin)

    if (!inicio) {
      contexto.addIssue({
        code: "custom",
        path: ["startDate"],
        message: MENSAJE_FECHA_INICIO_REQUERIDA,
      })
    } else if (!inicioValido) {
      contexto.addIssue({
        code: "custom",
        path: ["startDate"],
        message: MENSAJE_FECHA_EXPOSICION_INVALIDA,
      })
    }

    if (!fin) {
      contexto.addIssue({
        code: "custom",
        path: ["endDate"],
        message: MENSAJE_FECHA_FIN_REQUERIDA,
      })
    } else if (!finValido) {
      contexto.addIssue({
        code: "custom",
        path: ["endDate"],
        message: MENSAJE_FECHA_EXPOSICION_INVALIDA,
      })
    }

    if (inicioValido && finValido && fin <= inicio) {
      contexto.addIssue({
        code: "custom",
        path: ["endDate"],
        message: MENSAJE_RANGO_FECHAS_EXPOSICION,
      })
    }
  })

export type DatosExposicionFormulario = z.infer<typeof esquemaExposicion>

/** Normaliza la salida validada al dominio, usando null para fechas ausentes. */
export function aDatosExposicion(
  datos: DatosExposicionFormulario,
): DatosExposicion {
  const esTemporal = datos.type === "temporary"
  return {
    title: datos.title,
    type: datos.type,
    startDate: esTemporal ? (datos.startDate?.trim() ?? null) : null,
    endDate: esTemporal ? (datos.endDate?.trim() ?? null) : null,
    ticketPrice: datos.ticketPrice,
  }
}

export function erroresValidacionExposicion(
  error: z.ZodError,
): ErroresValidacionExposicion {
  const errores: ErroresValidacionExposicion = {}
  for (const issue of error.issues) {
    const campo = issue.path[0]
    if (campo === "title" && !errores.title) errores.title = issue.message
    else if (campo === "type" && !errores.type) errores.type = issue.message
    else if (campo === "startDate" && !errores.startDate)
      errores.startDate = issue.message
    else if (campo === "endDate" && !errores.endDate)
      errores.endDate = issue.message
    else if (campo === "ticketPrice" && !errores.ticketPrice)
      errores.ticketPrice = issue.message
  }
  return errores
}
