import type {
  ErroresValidacionUbicacion,
  UbicacionDTO,
} from "@/modules/inventario/application"

export type ResultadoRegistroUbicacionUI =
  | { ok: true; ubicacion: UbicacionDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionUbicacion
    }
  | {
      ok: false
      codigo: "duplicado" | "sin_permiso" | "error"
      mensaje: string
    }

export type ResultadoActualizarUbicacionUI =
  | { ok: true; ubicacion: UbicacionDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionUbicacion
    }
  | {
      ok: false
      codigo: "duplicado" | "no_encontrado" | "sin_permiso" | "error"
      mensaje: string
    }

export type ResultadoEliminarUbicacionUI =
  | { ok: true; id: number }
  | {
      ok: false
      codigo: "no_encontrado" | "referenciado" | "sin_permiso" | "error"
      mensaje: string
    }
