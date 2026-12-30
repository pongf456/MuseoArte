import type { Exposicion, ObraAsignada } from "../domain/exposicion"
import { compararExposicionesPorInicio } from "../domain/exposicion"

/** DTO de frontera: exposición lista para la pantalla de gestión. */
export type ExposicionDTO = Exposicion

export interface ObraAsignadaDTO {
  id: number
  name: string
  author: string
  type: ObraAsignada["type"]
  location: { id: number; name: string }
  isOwned: boolean
}

export function aObraAsignadaDTO(obra: ObraAsignada): ObraAsignadaDTO {
  return {
    id: obra.id,
    name: obra.name,
    author: obra.author,
    type: obra.type,
    location: { id: obra.location.id, name: obra.location.name },
    isOwned: obra.isOwned,
  }
}

export interface DetalleExposicionGestionDTO extends ExposicionDTO {
  obrasAsignadas: ObraAsignadaDTO[]
}

export function aExposicionDTO(exposicion: Exposicion): ExposicionDTO {
  return {
    id: exposicion.id,
    title: exposicion.title,
    type: exposicion.type,
    startDate: exposicion.startDate,
    endDate: exposicion.endDate,
    ticketPrice: exposicion.ticketPrice,
  }
}

export function ordenarExposicionesDTO(
  exposiciones: readonly ExposicionDTO[],
): ExposicionDTO[] {
  return [...exposiciones].sort(compararExposicionesPorInicio)
}

export interface ErroresValidacionExposicion {
  title?: string
  type?: string
  startDate?: string
  endDate?: string
  ticketPrice?: string
}

export type ResultadoRegistroExposicion =
  | { ok: true; exposicion: ExposicionDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionExposicion
    }
  | { ok: false; codigo: "duplicado"; mensaje: string }

export type ResultadoActualizacionExposicion =
  | { ok: true; exposicion: ExposicionDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionExposicion
    }
  | { ok: false; codigo: "duplicado"; mensaje: string }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }

export type ResultadoEliminacionExposicion =
  | { ok: true; id: number }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }
  | { ok: false; codigo: "referenciado"; mensaje: string }

export type ResultadoAsignarObrasExposicion =
  | { ok: true; exhibitionId: number; artworkIds: number[] }
  | { ok: false; codigo: "validacion"; mensaje: string }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }
  | { ok: false; codigo: "obra_no_encontrada"; mensaje: string }
  | { ok: false; codigo: "duplicado"; mensaje: string }

export type ResultadoDesasignarObraExposicion =
  | { ok: true; exhibitionId: number; artworkId: number }
  | { ok: false; codigo: "validacion"; mensaje: string }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }
  | { ok: false; codigo: "obra_no_encontrada"; mensaje: string }
