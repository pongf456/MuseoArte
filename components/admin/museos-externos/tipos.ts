import type {
  ErroresValidacionMuseoExterno,
  MuseoExternoDTO,
} from "@/modules/convenios/application"

export type ResultadoRegistroMuseoExternoUI =
  | { ok: true; museo: MuseoExternoDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionMuseoExterno
    }
  | {
      ok: false
      codigo: "duplicado" | "sin_permiso" | "error"
      mensaje: string
    }

export type ResultadoActualizarMuseoExternoUI =
  | { ok: true; museo: MuseoExternoDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionMuseoExterno
    }
  | {
      ok: false
      codigo:
        | "duplicado"
        | "no_encontrado"
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoEliminarMuseoExternoUI =
  | { ok: true; id: number }
  | {
      ok: false
      codigo: "no_encontrado" | "referenciado" | "sin_permiso" | "error"
      mensaje: string
    }
