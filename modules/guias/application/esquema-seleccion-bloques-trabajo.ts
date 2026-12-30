import { z } from "zod"
import {
  MENSAJE_BLOQUE_INVALIDO,
  MENSAJE_BLOQUE_REQUERIDO,
  MENSAJE_BLOQUES_REPETIDOS,
} from "../domain/bloque-trabajo"
import { MENSAJE_CUPO_INVALIDO } from "../domain/visita-guiada"

// Validación de frontera compartida entre formulario y caso de uso.
export const esquemaSeleccionBloquesTrabajo = z
  .object({
    bloques: z
      .array(
        z.object({
          scheduleId: z
            .number({ error: MENSAJE_BLOQUE_INVALIDO })
            .int(MENSAJE_BLOQUE_INVALIDO)
            .positive(MENSAJE_BLOQUE_INVALIDO),
          maxCapacity: z
            .number({ error: MENSAJE_CUPO_INVALIDO })
            .int(MENSAJE_CUPO_INVALIDO)
            .positive(MENSAJE_CUPO_INVALIDO),
        }),
        { error: MENSAJE_BLOQUE_REQUERIDO },
      )
      .min(1, MENSAJE_BLOQUE_REQUERIDO),
  })
  .superRefine((datos, contexto) => {
    const vistos = new Set<number>()
    datos.bloques.forEach((bloque, indice) => {
      if (vistos.has(bloque.scheduleId)) {
        contexto.addIssue({
          code: "custom",
          path: ["bloques", indice, "scheduleId"],
          message: MENSAJE_BLOQUES_REPETIDOS,
        })
      }
      vistos.add(bloque.scheduleId)
    })
  })

export type SeleccionBloquesFormulario = z.infer<
  typeof esquemaSeleccionBloquesTrabajo
>
