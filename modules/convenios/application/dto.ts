import type { MuseoExterno } from "../domain/museo-externo"
import { compararMuseosExternos } from "../domain/museo-externo"

/** DTO de frontera: museo externo listo para la pantalla de gestión. */
export interface MuseoExternoDTO {
  id: number
  name: string
}

export function aMuseoExternoDTO(museo: MuseoExterno): MuseoExternoDTO {
  return { id: museo.id, name: museo.name }
}

export function ordenarMuseosExternosDTO(
  museos: readonly MuseoExternoDTO[],
): MuseoExternoDTO[] {
  return [...museos].sort(compararMuseosExternos)
}

export interface ErroresValidacionMuseoExterno {
  name?: string
}

export type ResultadoRegistroMuseoExterno =
  | { ok: true; museo: MuseoExternoDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionMuseoExterno
    }
  | { ok: false; codigo: "duplicado"; mensaje: string }

export type ResultadoActualizacionMuseoExterno =
  | { ok: true; museo: MuseoExternoDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionMuseoExterno
    }
  | { ok: false; codigo: "duplicado"; mensaje: string }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }

export type ResultadoEliminacionMuseoExterno =
  | { ok: true; id: number }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }
  | { ok: false; codigo: "referenciado"; mensaje: string }
