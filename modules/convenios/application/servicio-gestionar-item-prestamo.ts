import {
  MENSAJE_DEVOLUCION_FECHA_INVALIDA,
  MENSAJE_ITEM_PRESTAMO_INVALIDO,
  MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO,
  MENSAJE_ITEM_SIN_RECEPCION,
  formatearMensajeConvenioNoFormalizado,
  formatearMensajeConvenioNoFormalizadoDevolucion,
  formatearMensajeItemNoDevoluble,
  formatearMensajeItemNoRecepcionable,
  formatearMensajeItemNoVerificable,
  obtenerEstadoItemTrasAccion,
  type AccionItemPrestamo,
} from "../domain/prestamo"
import type { GestionarItemPrestamo } from "../ports/in/gestionar-item-prestamo"
import type { RepositorioPrestamos } from "../ports/out/repositorio-prestamos"
import type { ResultadoGestionItemPrestamo } from "./dto"
import { esquemaGestionItemPrestamo } from "./esquema-gestion-item-prestamo"

export interface DependenciasServicioGestionarItemPrestamo {
  repositorioPrestamos: RepositorioPrestamos
}

function formatearMensajeItemInvalido(
  accion: AccionItemPrestamo,
  estadoItem: string,
): string {
  if (accion === "recepcion") return formatearMensajeItemNoRecepcionable(estadoItem)
  if (accion === "verificacion") return formatearMensajeItemNoVerificable(estadoItem)
  return formatearMensajeItemNoDevoluble(estadoItem)
}

export class ServicioGestionarItemPrestamo implements GestionarItemPrestamo {
  constructor(
    private readonly dependencias: DependenciasServicioGestionarItemPrestamo,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoGestionItemPrestamo> {
    const parseo = esquemaGestionItemPrestamo.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje:
          parseo.error.issues[0]?.message ?? MENSAJE_ITEM_PRESTAMO_INVALIDO,
      }
    }

    const { loanAgreementId, artworkId, accion } = parseo.data
    const resultado =
      await this.dependencias.repositorioPrestamos.gestionarItemPrestamo(
        loanAgreementId,
        artworkId,
        accion,
      )

    if (resultado.estado === "actualizado") {
      return {
        ok: true,
        loanAgreementId,
        artworkId,
        accion,
        estado: obtenerEstadoItemTrasAccion(accion),
        receivedAt: resultado.receivedAt,
        returnedAt: resultado.returnedAt,
      }
    }
    if (resultado.estado === "no_encontrado") {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_ITEM_PRESTAMO_NO_ENCONTRADO,
      }
    }
    if (resultado.estado === "convenio_no_formalizado") {
      return {
        ok: false,
        codigo: "estado_convenio_invalido",
        mensaje:
          accion === "devolucion"
            ? formatearMensajeConvenioNoFormalizadoDevolucion(
                resultado.estadoConvenio,
              )
            : formatearMensajeConvenioNoFormalizado(resultado.estadoConvenio),
      }
    }
    if (resultado.estado === "item_sin_recepcion") {
      return {
        ok: false,
        codigo: "estado_item_invalido",
        mensaje: MENSAJE_ITEM_SIN_RECEPCION,
      }
    }
    if (resultado.estado === "fechas_invalidas") {
      return {
        ok: false,
        codigo: "fechas_invalidas",
        mensaje: MENSAJE_DEVOLUCION_FECHA_INVALIDA,
      }
    }
    return {
      ok: false,
      codigo: "estado_item_invalido",
      mensaje: formatearMensajeItemInvalido(accion, resultado.estadoItem),
    }
  }
}
