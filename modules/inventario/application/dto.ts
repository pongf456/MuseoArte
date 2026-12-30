import type {
  ExposicionObra,
  ObraDetalle,
  ObraEnTransito,
  ObraInventario,
  PrestamoObra,
  ReferenciaMuseo,
  TipoObra,
} from "../domain/obra"
import { compararObras } from "../domain/obra"
import type { TipoUbicacion, Ubicacion } from "../domain/ubicacion"
import { compararUbicaciones } from "../domain/ubicacion"

/** DTO de frontera: ubicación lista para la pantalla de gestión. */
export interface UbicacionDTO {
  id: number
  name: string
  type: TipoUbicacion
}

export function aUbicacionDTO(ubicacion: Ubicacion): UbicacionDTO {
  return {
    id: ubicacion.id,
    name: ubicacion.name,
    type: ubicacion.type,
  }
}

export function ordenarUbicacionesDTO(
  ubicaciones: readonly UbicacionDTO[],
): UbicacionDTO[] {
  return [...ubicaciones].sort(compararUbicaciones)
}

export interface ErroresValidacionUbicacion {
  name?: string
  type?: string
}

export interface ErroresValidacionObra {
  name?: string
  author?: string
  type?: string
  artisticMovement?: string
  conservationStatus?: string
  creationYear?: string
  displayDate?: string
  insuredValue?: string
  isOwned?: string
  locationId?: string
  ownerMuseumId?: string
}

export type ResultadoRegistroObra =
  | { ok: true; obra: ObraResumenDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionObra
    }

export type ResultadoActualizarObra =
  | { ok: true; obra: ObraResumenDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionObra
    }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }

export type ResultadoEliminacionObra =
  | { ok: true; id: number; exposicionIds: number[] }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }
  | { ok: false; codigo: "referenciado"; mensaje: string }

export interface ObraEnTransitoDTO {
  id: number
  name: string
  author: string
  location: { id: number; name: string }
}

export function aObraEnTransitoDTO(obra: ObraEnTransito): ObraEnTransitoDTO {
  return {
    id: obra.id,
    name: obra.name,
    author: obra.author,
    location: { id: obra.location.id, name: obra.location.name },
  }
}

export type ResultadoReubicarObra =
  | { ok: true; obra: ObraResumenDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionObra
    }
  | {
      ok: false
      codigo: "no_encontrado" | "no_en_transito"
      mensaje: string
    }

export type ResultadoRegistroUbicacion =
  | { ok: true; ubicacion: UbicacionDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionUbicacion
    }
  | { ok: false; codigo: "duplicado"; mensaje: string }

export type ResultadoActualizacionUbicacion =
  | { ok: true; ubicacion: UbicacionDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionUbicacion
    }
  | { ok: false; codigo: "duplicado"; mensaje: string }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }

export type ResultadoEliminacionUbicacion =
  | { ok: true; id: number }
  | { ok: false; codigo: "no_encontrado"; mensaje: string }
  | { ok: false; codigo: "referenciado"; mensaje: string }

/** DTO de frontera con la información principal de una obra del inventario. */
export interface ObraResumenDTO {
  id: number
  name: string
  author: string
  type: TipoObra
  artisticMovement: string
  creationYear: number
  conservationStatus: string
  displayDate: string | null
  insuredValue: number
  isOwned: boolean
  location: { id: number; name: string }
  ownerMuseum: ReferenciaMuseo | null
}

/** DTO de detalle: obra con propietario, exposiciones y préstamos asociados. */
export interface ObraDetalleDTO extends ObraResumenDTO {
  exposiciones: ExposicionObra[]
  prestamos: PrestamoObra[]
}

export function aObraResumenDTO(obra: ObraInventario): ObraResumenDTO {
  return {
    id: obra.id,
    name: obra.name,
    author: obra.author,
    type: obra.type,
    artisticMovement: obra.artisticMovement,
    creationYear: obra.creationYear,
    conservationStatus: obra.conservationStatus,
    displayDate: obra.displayDate,
    insuredValue: obra.insuredValue,
    isOwned: obra.isOwned,
    location: { id: obra.location.id, name: obra.location.name },
    ownerMuseum: obra.ownerMuseum
      ? { id: obra.ownerMuseum.id, name: obra.ownerMuseum.name }
      : null,
  }
}

export function aObraDetalleDTO(obra: ObraDetalle): ObraDetalleDTO {
  return {
    ...aObraResumenDTO(obra),
    exposiciones: obra.exposiciones.map((exposicion) => ({ ...exposicion })),
    prestamos: obra.prestamos.map((prestamo) => ({
      ...prestamo,
      externalMuseum: { ...prestamo.externalMuseum },
      exhibition: { ...prestamo.exhibition },
    })),
  }
}

export function ordenarObrasDTO(
  obras: readonly ObraResumenDTO[],
): ObraResumenDTO[] {
  return [...obras].sort(compararObras)
}
