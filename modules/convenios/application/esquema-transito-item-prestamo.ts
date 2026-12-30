import { z } from "zod"
import { MENSAJE_ITEM_PRESTAMO_INVALIDO } from "../domain/prestamo"

// Validación de frontera para identificar el ítem de préstamo a transitar.
export const esquemaTransitoItemPrestamo = z.object({
  loanAgreementId: z
    .number({ error: MENSAJE_ITEM_PRESTAMO_INVALIDO })
    .int(MENSAJE_ITEM_PRESTAMO_INVALIDO)
    .positive(MENSAJE_ITEM_PRESTAMO_INVALIDO),
  artworkId: z
    .number({ error: MENSAJE_ITEM_PRESTAMO_INVALIDO })
    .int(MENSAJE_ITEM_PRESTAMO_INVALIDO)
    .positive(MENSAJE_ITEM_PRESTAMO_INVALIDO),
})

export type DatosTransitoItemPrestamoFormulario = z.infer<
  typeof esquemaTransitoItemPrestamo
>
