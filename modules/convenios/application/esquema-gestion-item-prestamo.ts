import { z } from "zod"
import {
  ACCIONES_ITEM_PRESTAMO,
  MENSAJE_ACCION_ITEM_PRESTAMO_INVALIDA,
  MENSAJE_ITEM_PRESTAMO_INVALIDO,
} from "../domain/prestamo"

// Validación de frontera para recepcionar o verificar un ítem de préstamo.
export const esquemaGestionItemPrestamo = z.object({
  loanAgreementId: z
    .number({ error: MENSAJE_ITEM_PRESTAMO_INVALIDO })
    .int(MENSAJE_ITEM_PRESTAMO_INVALIDO)
    .positive(MENSAJE_ITEM_PRESTAMO_INVALIDO),
  artworkId: z
    .number({ error: MENSAJE_ITEM_PRESTAMO_INVALIDO })
    .int(MENSAJE_ITEM_PRESTAMO_INVALIDO)
    .positive(MENSAJE_ITEM_PRESTAMO_INVALIDO),
  accion: z.enum(ACCIONES_ITEM_PRESTAMO, {
    error: MENSAJE_ACCION_ITEM_PRESTAMO_INVALIDA,
  }),
})

export type DatosGestionItemPrestamo = z.infer<
  typeof esquemaGestionItemPrestamo
>
