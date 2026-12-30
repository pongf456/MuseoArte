import type { MuseoExterno } from "../domain/museo-externo"
import { compararMuseosExternos } from "../domain/museo-externo"
import type {
  AccionItemPrestamo,
  ConvenioDetalle,
  ConvenioListado,
  EstadoConvenio,
  EstadoItemPrestamo,
  ItemPrestamoDetalle,
  RespuestaSolicitudPrestamo,
} from "../domain/prestamo"
import { compararConveniosPorInicio } from "../domain/prestamo"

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

/** DTO de frontera: ítem solicitado de un convenio formalizado pendiente de tránsito. */
export interface ItemPrestamoPendienteDTO {
  loanAgreementId: number
  artworkId: number
  artworkName: string
  artworkAuthor: string
  externalMuseumName: string
  exhibitionTitle: string
  startDate: string
  endDate: string
}

export function aItemPrestamoPendienteDTO(
  item: ItemPrestamoPendienteDTO,
): ItemPrestamoPendienteDTO {
  return { ...item }
}

export type ResultadoRegistroTransitoItemPrestamo =
  | { ok: true; loanAgreementId: number; artworkId: number }
  | {
      ok: false
      codigo:
        | "validacion"
        | "no_encontrado"
        | "convenio_no_formalizado"
        | "item_no_solicitado"
      mensaje: string
    }

export type ResultadoGestionItemPrestamo =
  | {
      ok: true
      loanAgreementId: number
      artworkId: number
      accion: AccionItemPrestamo
      estado: "received" | "verified" | "returned"
      receivedAt: string
      returnedAt: string | null
    }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
    }
  | {
      ok: false
      codigo:
        | "no_encontrado"
        | "estado_convenio_invalido"
        | "estado_item_invalido"
        | "fechas_invalidas"
      mensaje: string
    }

export interface ErroresValidacionSolicitudPrestamo {
  externalMuseumId?: string
  exhibitionId?: string
  startDate?: string
  endDate?: string
  artworkIds?: string
}

/** DTO de frontera: convenio listo para el listado del backoffice. */
export interface ConvenioListadoDTO {
  id: number
  status: EstadoConvenio
  startDate: string
  endDate: string
  externalMuseum: { id: number; name: string }
  exhibition: { id: number; title: string; type: string }
}

export function aConvenioListadoDTO(
  convenio: ConvenioListado,
): ConvenioListadoDTO {
  return {
    id: convenio.id,
    status: convenio.status,
    startDate: convenio.startDate,
    endDate: convenio.endDate,
    externalMuseum: { ...convenio.externalMuseum },
    exhibition: { ...convenio.exhibition },
  }
}

export function ordenarConveniosDTO(
  convenios: readonly ConvenioListadoDTO[],
): ConvenioListadoDTO[] {
  return [...convenios].sort(compararConveniosPorInicio)
}

export interface ItemPrestamoDetalleDTO {
  artworkId: number
  artworkName: string
  artworkAuthor: string
  status: EstadoItemPrestamo
  receivedAt: string | null
  returnedAt: string | null
}

export interface ConvenioDetalleDTO extends ConvenioListadoDTO {
  signedAt: string | null
  items: ItemPrestamoDetalleDTO[]
}

export function aItemPrestamoDetalleDTO(
  item: ItemPrestamoDetalle,
): ItemPrestamoDetalleDTO {
  return { ...item }
}

export function aConvenioDetalleDTO(
  convenio: ConvenioDetalle,
): ConvenioDetalleDTO {
  return {
    ...aConvenioListadoDTO(convenio),
    signedAt: convenio.signedAt,
    items: convenio.items.map(aItemPrestamoDetalleDTO),
  }
}

export type ResultadoSolicitudPrestamo =
  | { ok: true; convenioId: number }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionSolicitudPrestamo
    }
  | {
      ok: false
      codigo:
        | "duplicado"
        | "museo_no_encontrado"
        | "exposicion_no_encontrada"
        | "exposicion_no_temporal"
        | "obras_no_encontradas"
        | "obras_no_elegibles"
        | "referencia_no_encontrada"
      mensaje: string
    }

export interface ErroresValidacionRespuestaPrestamo {
  loanAgreementId?: string
  respuesta?: string
}

export type ResultadoRespuestaPrestamo =
  | {
      ok: true
      convenioId: number
      estado: RespuestaSolicitudPrestamo
      estadoItems: EstadoItemPrestamo
    }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionRespuestaPrestamo
    }
  | {
      ok: false
      codigo: "no_encontrado" | "estado_invalido"
      mensaje: string
    }

export interface ErroresValidacionFormalizacionPrestamo {
  loanAgreementId?: string
  signedAt?: string
}

export type ResultadoFormalizacionPrestamo =
  | {
      ok: true
      convenioId: number
      estado: EstadoConvenio
      signedAt: string
    }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionFormalizacionPrestamo
    }
  | {
      ok: false
      codigo: "no_encontrado" | "estado_invalido"
      mensaje: string
    }

export interface ItemPrestamoPendienteCierreDTO {
  artworkId: number
  artworkName: string
  status: EstadoItemPrestamo
}

export function aItemPrestamoPendienteCierreDTO(
  item: ItemPrestamoPendienteCierreDTO,
): ItemPrestamoPendienteCierreDTO {
  return { ...item }
}

export interface ErroresValidacionCierrePrestamo {
  loanAgreementId?: string
}

export type ResultadoCierrePrestamo =
  | {
      ok: true
      convenioId: number
      estado: EstadoConvenio
    }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionCierrePrestamo
    }
  | {
      ok: false
      codigo: "no_encontrado" | "estado_invalido"
      mensaje: string
    }
  | {
      ok: false
      codigo: "items_pendientes"
      mensaje: string
      itemsPendientes: ItemPrestamoPendienteCierreDTO[]
    }
