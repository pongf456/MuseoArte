import { z } from "zod"
import {
  MAX_LONGITUD_NOMBRE_UBICACION,
  MENSAJE_NOMBRE_UBICACION_LARGO,
  MENSAJE_NOMBRE_UBICACION_REQUERIDO,
  MENSAJE_TIPO_UBICACION_INVALIDO,
  TIPOS_UBICACION,
} from "../domain/ubicacion"
import type { ErroresValidacionUbicacion } from "./dto"

// Validación de frontera compartida entre formulario y casos de uso.
export const esquemaUbicacion = z.object({
  name: z
    .string({ error: MENSAJE_NOMBRE_UBICACION_REQUERIDO })
    .trim()
    .min(1, MENSAJE_NOMBRE_UBICACION_REQUERIDO)
    .max(MAX_LONGITUD_NOMBRE_UBICACION, MENSAJE_NOMBRE_UBICACION_LARGO),
  type: z.enum(TIPOS_UBICACION, { error: MENSAJE_TIPO_UBICACION_INVALIDO }),
})

export type DatosUbicacionFormulario = z.infer<typeof esquemaUbicacion>

export function erroresValidacionUbicacion(
  error: z.ZodError,
): ErroresValidacionUbicacion {
  const errores: ErroresValidacionUbicacion = {}
  const nombre = error.issues.find((issue) => issue.path[0] === "name")
  if (nombre) errores.name = nombre.message
  const tipo = error.issues.find((issue) => issue.path[0] === "type")
  if (tipo) errores.type = tipo.message
  return errores
}
