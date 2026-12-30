import { z } from "zod"
import {
  MENSAJE_DIA_INVALIDO,
  MENSAJE_HORA_INVALIDA,
  MENSAJE_RANGO_HORAS,
  normalizarHora,
} from "../domain/horario"

function esquemaHora(mensajeVacio: string) {
  return z
    .string({ error: mensajeVacio })
    .trim()
    .min(1, mensajeVacio)
    .refine((valor) => normalizarHora(valor) !== null, MENSAJE_HORA_INVALIDA)
}

// Validación de frontera compartida entre formulario y caso de uso.
export const esquemaRegistroHorario = z
  .object({
    day: z
      .number({ error: MENSAJE_DIA_INVALIDO })
      .int(MENSAJE_DIA_INVALIDO)
      .min(1, MENSAJE_DIA_INVALIDO)
      .max(7, MENSAJE_DIA_INVALIDO),
    startTime: esquemaHora("Ingresa la hora de inicio"),
    endTime: esquemaHora("Ingresa la hora de fin"),
  })
  .superRefine((datos, contexto) => {
    const inicio = normalizarHora(datos.startTime)
    const fin = normalizarHora(datos.endTime)
    if (!inicio || !fin) return
    if (fin <= inicio) {
      contexto.addIssue({
        code: "custom",
        path: ["endTime"],
        message: MENSAJE_RANGO_HORAS,
      })
    }
  })

export type RegistroHorarioFormulario = z.infer<
  typeof esquemaRegistroHorario
>
