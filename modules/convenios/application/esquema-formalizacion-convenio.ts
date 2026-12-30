import { z } from "zod"
import {
  MENSAJE_CONVENIO_INVALIDO,
  MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA,
  MENSAJE_FECHA_FIRMA_PRESTAMO_REQUERIDA,
  esFechaPrestamoValida,
} from "../domain/prestamo"
import type { ErroresValidacionFormalizacionPrestamo } from "./dto"

// Validación de frontera para formalizar un convenio aprobado.
export const esquemaFormalizacionConvenio = z.object({
  loanAgreementId: z
    .number({ error: MENSAJE_CONVENIO_INVALIDO })
    .int(MENSAJE_CONVENIO_INVALIDO)
    .positive(MENSAJE_CONVENIO_INVALIDO),
  signedAt: z
    .string({ error: MENSAJE_FECHA_FIRMA_PRESTAMO_REQUERIDA })
    .trim()
    .superRefine((valor, ctx) => {
      if (!valor) {
        ctx.addIssue({
          code: "custom",
          message: MENSAJE_FECHA_FIRMA_PRESTAMO_REQUERIDA,
        })
        return
      }
      if (!esFechaPrestamoValida(valor)) {
        ctx.addIssue({
          code: "custom",
          message: MENSAJE_FECHA_FIRMA_PRESTAMO_INVALIDA,
        })
      }
    }),
})

export type DatosFormalizacionConvenio = z.infer<
  typeof esquemaFormalizacionConvenio
>

const CAMPOS_VALIDACION: readonly (keyof ErroresValidacionFormalizacionPrestamo)[] =
  ["loanAgreementId", "signedAt"]

export function erroresValidacionFormalizacionPrestamo(
  error: z.ZodError,
): ErroresValidacionFormalizacionPrestamo {
  const errores: ErroresValidacionFormalizacionPrestamo = {}
  for (const issue of error.issues) {
    const campo = issue.path[0]
    if (typeof campo !== "string") continue
    if (
      !CAMPOS_VALIDACION.includes(
        campo as keyof ErroresValidacionFormalizacionPrestamo,
      )
    ) {
      continue
    }
    const clave = campo as keyof ErroresValidacionFormalizacionPrestamo
    if (!errores[clave]) errores[clave] = issue.message
  }
  return errores
}
