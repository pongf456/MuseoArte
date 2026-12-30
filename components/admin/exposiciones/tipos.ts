import type {
  ErroresValidacionExposicion,
  ExposicionDTO,
} from "@/modules/catalogo/application"

export type ResultadoRegistroExposicionUI =
  | { ok: true; exposicion: ExposicionDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionExposicion
    }
  | {
      ok: false
      codigo: "duplicado" | "sin_permiso" | "error"
      mensaje: string
    }

export type ResultadoActualizarExposicionUI =
  | { ok: true; exposicion: ExposicionDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionExposicion
    }
  | {
      ok: false
      codigo: "duplicado" | "no_encontrado" | "sin_permiso" | "error"
      mensaje: string
    }

export type ResultadoEliminarExposicionUI =
  | { ok: true; id: number }
  | {
      ok: false
      codigo:
        | "no_encontrado"
        | "referenciado"
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoAsignarObrasUI =
  | { ok: true; exhibitionId: number; artworkIds: number[] }
  | {
      ok: false
      codigo:
        | "validacion"
        | "no_encontrado"
        | "obra_no_encontrada"
        | "duplicado"
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoDesasignarObraUI =
  | { ok: true; exhibitionId: number; artworkId: number }
  | {
      ok: false
      codigo:
        | "validacion"
        | "no_encontrado"
        | "obra_no_encontrada"
        | "sin_permiso"
        | "error"
      mensaje: string
    }
