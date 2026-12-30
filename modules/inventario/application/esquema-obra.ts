import { z } from "zod"
import {
  MAX_LONGITUD_AUTOR_OBRA,
  MAX_LONGITUD_CORRIENTE_OBRA,
  MAX_LONGITUD_ESTADO_CONSERVACION_OBRA,
  MAX_LONGITUD_NOMBRE_OBRA,
  MAX_VALOR_ASEGURADO_OBRA,
  MENSAJE_ANIO_OBRA_INVALIDO,
  MENSAJE_AUTOR_OBRA_LARGO,
  MENSAJE_AUTOR_OBRA_REQUERIDO,
  MENSAJE_CORRIENTE_OBRA_LARGA,
  MENSAJE_CORRIENTE_OBRA_REQUERIDA,
  MENSAJE_ESTADO_CONSERVACION_OBRA_LARGO,
  MENSAJE_ESTADO_CONSERVACION_OBRA_REQUERIDO,
  MENSAJE_FECHA_EXHIBICION_INVALIDA,
  MENSAJE_MUSEO_OBRA_REQUERIDO,
  MENSAJE_NOMBRE_OBRA_LARGO,
  MENSAJE_NOMBRE_OBRA_REQUERIDO,
  MENSAJE_PROPIEDAD_OBRA_INVALIDA,
  MENSAJE_PROPIEDAD_OBRA_REQUERIDA,
  MENSAJE_TIPO_OBRA_INVALIDO,
  MENSAJE_UBICACION_OBRA_REQUERIDA,
  MENSAJE_VALOR_ASEGURADO_EXCESIVO,
  MENSAJE_VALOR_ASEGURADO_INVALIDO,
  TIPOS_OBRA,
  esAnioObraValido,
  esFechaExhibicionValida,
  esValorAseguradoValido,
} from "../domain/obra"
import type { ErroresValidacionObra } from "./dto"

// Validación de frontera compartida entre formulario y caso de uso.
export const esquemaNuevaObra = z
  .object({
    name: z
      .string({ error: MENSAJE_NOMBRE_OBRA_REQUERIDO })
      .trim()
      .min(1, MENSAJE_NOMBRE_OBRA_REQUERIDO)
      .max(MAX_LONGITUD_NOMBRE_OBRA, MENSAJE_NOMBRE_OBRA_LARGO),
    author: z
      .string({ error: MENSAJE_AUTOR_OBRA_REQUERIDO })
      .trim()
      .min(1, MENSAJE_AUTOR_OBRA_REQUERIDO)
      .max(MAX_LONGITUD_AUTOR_OBRA, MENSAJE_AUTOR_OBRA_LARGO),
    type: z.enum(TIPOS_OBRA, { error: MENSAJE_TIPO_OBRA_INVALIDO }),
    artisticMovement: z
      .string({ error: MENSAJE_CORRIENTE_OBRA_REQUERIDA })
      .trim()
      .min(1, MENSAJE_CORRIENTE_OBRA_REQUERIDA)
      .max(MAX_LONGITUD_CORRIENTE_OBRA, MENSAJE_CORRIENTE_OBRA_LARGA),
    conservationStatus: z
      .string({ error: MENSAJE_ESTADO_CONSERVACION_OBRA_REQUERIDO })
      .trim()
      .min(1, MENSAJE_ESTADO_CONSERVACION_OBRA_REQUERIDO)
      .max(
        MAX_LONGITUD_ESTADO_CONSERVACION_OBRA,
        MENSAJE_ESTADO_CONSERVACION_OBRA_LARGO,
      ),
    creationYear: z
      .number({ error: MENSAJE_ANIO_OBRA_INVALIDO })
      .int(MENSAJE_ANIO_OBRA_INVALIDO)
      .refine(esAnioObraValido, MENSAJE_ANIO_OBRA_INVALIDO),
    displayDate: z
      .string({ error: MENSAJE_FECHA_EXHIBICION_INVALIDA })
      .trim()
      .refine(
        (valor) => valor === "" || esFechaExhibicionValida(valor),
        MENSAJE_FECHA_EXHIBICION_INVALIDA,
      ),
    insuredValue: z
      .number({ error: MENSAJE_VALOR_ASEGURADO_INVALIDO })
      .refine((valor) => valor >= 0, MENSAJE_VALOR_ASEGURADO_INVALIDO)
      .refine(
        (valor) => valor <= MAX_VALOR_ASEGURADO_OBRA,
        MENSAJE_VALOR_ASEGURADO_EXCESIVO,
      )
      .refine(esValorAseguradoValido, MENSAJE_VALOR_ASEGURADO_INVALIDO),
    isOwned: z.boolean({ error: MENSAJE_PROPIEDAD_OBRA_REQUERIDA }),
    locationId: z
      .number({ error: MENSAJE_UBICACION_OBRA_REQUERIDA })
      .int(MENSAJE_UBICACION_OBRA_REQUERIDA)
      .positive(MENSAJE_UBICACION_OBRA_REQUERIDA),
    ownerMuseumId: z
      .number({ error: MENSAJE_MUSEO_OBRA_REQUERIDO })
      .int(MENSAJE_MUSEO_OBRA_REQUERIDO)
      .positive(MENSAJE_MUSEO_OBRA_REQUERIDO)
      .nullable()
      .optional(),
  })
  .superRefine((datos, ctx) => {
    if (datos.isOwned && datos.ownerMuseumId != null) {
      ctx.addIssue({
        code: "custom",
        path: ["ownerMuseumId"],
        message: MENSAJE_PROPIEDAD_OBRA_INVALIDA,
      })
    }
    if (!datos.isOwned && datos.ownerMuseumId == null) {
      ctx.addIssue({
        code: "custom",
        path: ["ownerMuseumId"],
        message: MENSAJE_MUSEO_OBRA_REQUERIDO,
      })
    }
  })

export type DatosObraFormulario = z.infer<typeof esquemaNuevaObra>

const CAMPOS_VALIDACION: readonly (keyof ErroresValidacionObra)[] = [
  "name",
  "author",
  "type",
  "artisticMovement",
  "conservationStatus",
  "creationYear",
  "displayDate",
  "insuredValue",
  "isOwned",
  "locationId",
  "ownerMuseumId",
]

export function erroresValidacionObra(
  error: z.ZodError,
): ErroresValidacionObra {
  const errores: ErroresValidacionObra = {}
  for (const issue of error.issues) {
    const campo = issue.path[0]
    if (typeof campo !== "string") continue
    if (!CAMPOS_VALIDACION.includes(campo as keyof ErroresValidacionObra)) {
      continue
    }
    const clave = campo as keyof ErroresValidacionObra
    if (!errores[clave]) errores[clave] = issue.message
  }
  return errores
}
