import { z } from "zod"
import {
  MAX_LONGITUD_NOMBRE_GUIA,
  MENSAJE_APELLIDOS_LARGOS,
  MENSAJE_APELLIDOS_REQUERIDOS,
  MENSAJE_NOMBRES_LARGOS,
  MENSAJE_NOMBRES_REQUERIDOS,
  MENSAJE_USUARIO_REQUERIDO,
} from "../domain/guia"

// Validación de frontera compartida entre formulario y caso de uso.
export const esquemaRegistroGuia = z.object({
  userId: z
    .number({ error: MENSAJE_USUARIO_REQUERIDO })
    .int(MENSAJE_USUARIO_REQUERIDO)
    .positive(MENSAJE_USUARIO_REQUERIDO),
  names: z
    .string({ error: MENSAJE_NOMBRES_REQUERIDOS })
    .trim()
    .min(1, MENSAJE_NOMBRES_REQUERIDOS)
    .max(MAX_LONGITUD_NOMBRE_GUIA, MENSAJE_NOMBRES_LARGOS),
  surnames: z
    .string({ error: MENSAJE_APELLIDOS_REQUERIDOS })
    .trim()
    .min(1, MENSAJE_APELLIDOS_REQUERIDOS)
    .max(MAX_LONGITUD_NOMBRE_GUIA, MENSAJE_APELLIDOS_LARGOS),
})

export type RegistroGuiaFormulario = z.infer<typeof esquemaRegistroGuia>
