import { z } from "zod"
import {
  MAX_LONGITUD_NOMBRE_MUSEO,
  MENSAJE_NOMBRE_MUSEO_LARGO,
  MENSAJE_NOMBRE_MUSEO_REQUERIDO,
} from "../domain/museo-externo"

// Validación de frontera compartida entre formulario y casos de uso.
export const esquemaMuseoExterno = z.object({
  name: z
    .string({ error: MENSAJE_NOMBRE_MUSEO_REQUERIDO })
    .trim()
    .min(1, MENSAJE_NOMBRE_MUSEO_REQUERIDO)
    .max(MAX_LONGITUD_NOMBRE_MUSEO, MENSAJE_NOMBRE_MUSEO_LARGO),
})

export type DatosMuseoExternoFormulario = z.infer<typeof esquemaMuseoExterno>
