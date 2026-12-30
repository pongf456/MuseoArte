import { z } from "zod"
import {
  MENSAJE_CONVENIO_INVALIDO,
  MENSAJE_RESPUESTA_PRESTAMO_INVALIDA,
  RESPUESTAS_SOLICITUD_PRESTAMO,
} from "../domain/prestamo"
import type { ErroresValidacionRespuestaPrestamo } from "./dto"

// Validación de frontera para registrar la respuesta del museo externo.
export const esquemaRespuestaSolicitudPrestamo = z.object({
  loanAgreementId: z
    .number({ error: MENSAJE_CONVENIO_INVALIDO })
    .int(MENSAJE_CONVENIO_INVALIDO)
    .positive(MENSAJE_CONVENIO_INVALIDO),
  respuesta: z.enum(RESPUESTAS_SOLICITUD_PRESTAMO, {
    error: MENSAJE_RESPUESTA_PRESTAMO_INVALIDA,
  }),
})

export type DatosRespuestaSolicitudPrestamo = z.infer<
  typeof esquemaRespuestaSolicitudPrestamo
>

const CAMPOS_VALIDACION: readonly (keyof ErroresValidacionRespuestaPrestamo)[] =
  ["loanAgreementId", "respuesta"]

export function erroresValidacionRespuestaPrestamo(
  error: z.ZodError,
): ErroresValidacionRespuestaPrestamo {
  const errores: ErroresValidacionRespuestaPrestamo = {}
  for (const issue of error.issues) {
    const campo = issue.path[0]
    if (typeof campo !== "string") continue
    if (
      !CAMPOS_VALIDACION.includes(
        campo as keyof ErroresValidacionRespuestaPrestamo,
      )
    ) {
      continue
    }
    const clave = campo as keyof ErroresValidacionRespuestaPrestamo
    if (!errores[clave]) errores[clave] = issue.message
  }
  return errores
}
