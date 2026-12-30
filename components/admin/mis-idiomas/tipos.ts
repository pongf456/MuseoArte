import type {
  ErroresValidacionIdiomaGuia,
  IdiomaDTO,
} from "@/modules/guias/application"

export type ResultadoAgregarIdiomaUI =
  | { ok: true; idioma: IdiomaDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionIdiomaGuia
    }
  | {
      ok: false
      codigo:
        | "guia_no_vinculado"
        | "duplicado"
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoEliminarIdiomaUI =
  | { ok: true; languageId: number }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionIdiomaGuia
    }
  | {
      ok: false
      codigo:
        | "guia_no_vinculado"
        | "no_asignado"
        | "sin_permiso"
        | "error"
      mensaje: string
    }
