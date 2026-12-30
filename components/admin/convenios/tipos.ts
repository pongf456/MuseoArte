import type {
  AccionItemPrestamo,
  EstadoConvenio,
  EstadoItemPrestamo,
  RespuestaSolicitudPrestamo,
} from "@/modules/convenios/domain"
import type {
  ErroresValidacionCierrePrestamo,
  ErroresValidacionFormalizacionPrestamo,
  ErroresValidacionRespuestaPrestamo,
  ErroresValidacionSolicitudPrestamo,
  ItemPrestamoPendienteCierreDTO,
} from "@/modules/convenios/application"

export type ResultadoSolicitudPrestamoUI =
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
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoRespuestaPrestamoUI =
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
      codigo:
        | "no_encontrado"
        | "estado_invalido"
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoFormalizacionPrestamoUI =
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
      codigo:
        | "no_encontrado"
        | "estado_invalido"
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ResultadoCierrePrestamoUI =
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
      codigo:
        | "no_encontrado"
        | "estado_invalido"
        | "sin_permiso"
        | "error"
      mensaje: string
    }
  | {
      ok: false
      codigo: "items_pendientes"
      mensaje: string
      itemsPendientes: ItemPrestamoPendienteCierreDTO[]
    }

export type ResultadoGestionItemPrestamoUI =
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
        | "sin_permiso"
        | "error"
      mensaje: string
    }

export type ActualizacionItemPrestamo = {
  artworkId: number
  estado: EstadoItemPrestamo
  receivedAt: string
  returnedAt: string | null
}
