import {
  ErrorConvenioDuplicado,
  ErrorReferenciaPrestamoNoEncontrada,
  MENSAJE_CONVENIO_YA_EXISTE,
  MENSAJE_EXPOSICION_PRESTAMO_NO_EXISTE,
  MENSAJE_EXPOSICION_PRESTAMO_NO_TEMPORAL,
  MENSAJE_MUSEO_PRESTAMO_NO_EXISTE,
  MENSAJE_PRESTAMO_OBRAS_NO_EXISTEN,
  MENSAJE_REFERENCIA_PRESTAMO_NO_DISPONIBLE,
  esExposicionTemporalConvenio,
  formatearMensajeObrasNoElegibles,
  obtenerObrasNoElegibles,
} from "../domain/prestamo"
import type { SolicitarPrestamo } from "../ports/in/solicitar-prestamo"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import type { ResultadoSolicitudPrestamo } from "./dto"
import {
  erroresValidacionSolicitudPrestamo,
  esquemaSolicitudPrestamo,
} from "./esquema-solicitud-prestamo"

export interface DependenciasServicioSolicitarPrestamo {
  repositorioConvenios: RepositorioConvenios
}

export class ServicioSolicitarPrestamo implements SolicitarPrestamo {
  constructor(
    private readonly dependencias: DependenciasServicioSolicitarPrestamo,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoSolicitudPrestamo> {
    const parseo = esquemaSolicitudPrestamo.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la solicitud de préstamo.",
        errores: erroresValidacionSolicitudPrestamo(parseo.error),
      }
    }

    const { externalMuseumId, exhibitionId, startDate, endDate, artworkIds } =
      parseo.data
    const repositorio = this.dependencias.repositorioConvenios

    if (await repositorio.existeConvenio(exhibitionId, externalMuseumId)) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_CONVENIO_YA_EXISTE,
      }
    }

    if (!(await repositorio.existeMuseoExterno(externalMuseumId))) {
      return {
        ok: false,
        codigo: "museo_no_encontrado",
        mensaje: MENSAJE_MUSEO_PRESTAMO_NO_EXISTE,
      }
    }

    const exposicion = await repositorio.obtenerExposicion(exhibitionId)
    if (!exposicion) {
      return {
        ok: false,
        codigo: "exposicion_no_encontrada",
        mensaje: MENSAJE_EXPOSICION_PRESTAMO_NO_EXISTE,
      }
    }
    if (!esExposicionTemporalConvenio(exposicion.type)) {
      return {
        ok: false,
        codigo: "exposicion_no_temporal",
        mensaje: MENSAJE_EXPOSICION_PRESTAMO_NO_TEMPORAL,
      }
    }

    const obras = await repositorio.obtenerObras(artworkIds)
    if (obras.length !== artworkIds.length) {
      return {
        ok: false,
        codigo: "obras_no_encontradas",
        mensaje: MENSAJE_PRESTAMO_OBRAS_NO_EXISTEN,
      }
    }

    const noElegibles = obtenerObrasNoElegibles(obras, externalMuseumId)
    if (noElegibles.length > 0) {
      return {
        ok: false,
        codigo: "obras_no_elegibles",
        mensaje: formatearMensajeObrasNoElegibles(noElegibles),
      }
    }

    try {
      const convenio = await repositorio.crearSolicitud({
        externalMuseumId,
        exhibitionId,
        startDate,
        endDate,
        artworkIds,
      })
      return { ok: true, convenioId: convenio.id }
    } catch (error) {
      if (error instanceof ErrorConvenioDuplicado) {
        return {
          ok: false,
          codigo: "duplicado",
          mensaje: MENSAJE_CONVENIO_YA_EXISTE,
        }
      }
      if (error instanceof ErrorReferenciaPrestamoNoEncontrada) {
        return {
          ok: false,
          codigo: "referencia_no_encontrada",
          mensaje: MENSAJE_REFERENCIA_PRESTAMO_NO_DISPONIBLE,
        }
      }
      throw error
    }
  }
}
