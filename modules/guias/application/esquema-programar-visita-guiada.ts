import { z } from "zod"
import {
  MENSAJE_CUPO_INVALIDO,
  MENSAJE_GUIA_REQUERIDO,
  MENSAJE_HORARIO_REQUERIDO,
} from "../domain/visita-guiada"

// Validación de frontera compartida entre formulario y caso de uso.
export const esquemaProgramarVisitaGuiada = z.object({
  guideId: z
    .number({ error: MENSAJE_GUIA_REQUERIDO })
    .int(MENSAJE_GUIA_REQUERIDO)
    .positive(MENSAJE_GUIA_REQUERIDO),
  scheduleId: z
    .number({ error: MENSAJE_HORARIO_REQUERIDO })
    .int(MENSAJE_HORARIO_REQUERIDO)
    .positive(MENSAJE_HORARIO_REQUERIDO),
  maxCapacity: z
    .number({ error: MENSAJE_CUPO_INVALIDO })
    .int(MENSAJE_CUPO_INVALIDO)
    .positive(MENSAJE_CUPO_INVALIDO),
})

export type RegistroVisitaGuiadaFormulario = z.infer<
  typeof esquemaProgramarVisitaGuiada
>
