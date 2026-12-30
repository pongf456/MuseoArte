import type {
  ErroresValidacionObra,
  ObraResumenDTO,
} from "@/modules/inventario/application"

export type ResultadoRegistroObraUI =
  | { ok: true; obra: ObraResumenDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionObra
    }
  | { ok: false; codigo: "sin_permiso" | "error"; mensaje: string }

export type ResultadoActualizarObraUI =
  | { ok: true; obra: ObraResumenDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionObra
    }
  | {
      ok: false
      codigo: "no_encontrado" | "sin_permiso" | "error"
      mensaje: string
    }

export type ResultadoEliminarObraUI =
  | { ok: true; id: number }
  | {
      ok: false
      codigo: "no_encontrado" | "referenciado" | "sin_permiso" | "error"
      mensaje: string
    }

export type ResultadoRegistrarTransitoObraUI =
  | { ok: true; loanAgreementId: number; artworkId: number }
  | {
      ok: false
      codigo:
        | "validacion"
        | "no_encontrado"
        | "convenio_no_formalizado"
        | "item_no_solicitado"
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoReubicarObraUI =
  | { ok: true; obra: ObraResumenDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionObra
    }
  | {
      ok: false
      codigo: "no_encontrado" | "no_en_transito" | "sin_permiso" | "error"
      mensaje: string
    }
