import { z } from "zod"
import {
  MENSAJE_GUIA_NO_ENCONTRADO,
  MENSAJE_IDIOMA_INVALIDO,
  MENSAJE_IDIOMAS_REQUERIDOS,
} from "../domain/guia"

// Validación de frontera compartida entre formulario y caso de uso.
export const esquemaAsignacionIdiomas = z.object({
  guideId: z
    .number({ error: MENSAJE_GUIA_NO_ENCONTRADO })
    .int(MENSAJE_GUIA_NO_ENCONTRADO)
    .positive(MENSAJE_GUIA_NO_ENCONTRADO),
  languageIds: z
    .array(
      z
        .number({ error: MENSAJE_IDIOMA_INVALIDO })
        .int(MENSAJE_IDIOMA_INVALIDO)
        .positive(MENSAJE_IDIOMA_INVALIDO),
      { error: MENSAJE_IDIOMAS_REQUERIDOS },
    )
    .min(1, MENSAJE_IDIOMAS_REQUERIDOS),
})

export type AsignacionIdiomasFormulario = z.infer<
  typeof esquemaAsignacionIdiomas
>
