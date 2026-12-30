import { z } from "zod"
import { MENSAJE_IDIOMA_REQUERIDO } from "../domain/guia"

// Validación de frontera compartida entre formulario y casos de uso de idiomas del guía.
export const esquemaIdiomaGuia = z.object({
  languageId: z
    .number({ error: MENSAJE_IDIOMA_REQUERIDO })
    .int(MENSAJE_IDIOMA_REQUERIDO)
    .positive(MENSAJE_IDIOMA_REQUERIDO),
})

export type IdiomaGuiaFormulario = z.infer<typeof esquemaIdiomaGuia>
