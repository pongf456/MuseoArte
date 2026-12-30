import { z } from "zod"
import { MENSAJE_CONVENIO_INVALIDO } from "../domain/prestamo"
import type { ErroresValidacionCierrePrestamo } from "./dto"

// Validación de frontera para cerrar un convenio formalizado.
export const esquemaCierreConvenio = z.object({
  loanAgreementId: z
    .number({ error: MENSAJE_CONVENIO_INVALIDO })
    .int(MENSAJE_CONVENIO_INVALIDO)
    .positive(MENSAJE_CONVENIO_INVALIDO),
})

export type DatosCierreConvenio = z.infer<typeof esquemaCierreConvenio>

export function erroresValidacionCierrePrestamo(
  error: z.ZodError,
): ErroresValidacionCierrePrestamo {
  const errores: ErroresValidacionCierrePrestamo = {}
  for (const issue of error.issues) {
    if (issue.path[0] === "loanAgreementId" && !errores.loanAgreementId) {
      errores.loanAgreementId = issue.message
    }
  }
  return errores
}
