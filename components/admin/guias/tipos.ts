import type {
  ErroresValidacionAsignacionIdiomas,
  ErroresValidacionGuia,
  GuiaDTO,
} from "@/modules/guias/application"

export type ResultadoRegistroGuiaUI =
  | { ok: true; guia: GuiaDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionGuia
    }
  | {
      ok: false
      codigo:
        | "usuario_no_existe"
        | "usuario_inactivo"
        | "usuario_ya_es_guia"
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoAsignacionIdiomasUI =
  | { ok: true; guia: GuiaDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionAsignacionIdiomas
    }
  | {
      ok: false
      codigo: "guia_no_encontrada" | "sin_permiso" | "error"
      mensaje: string
    }
