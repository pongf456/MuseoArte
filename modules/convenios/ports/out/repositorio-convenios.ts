import type { FiltrosConvenios } from "../../domain/consulta-convenio"
import type {
  ConvenioDetalle,
  ConvenioListado,
  ConvenioPrestamo,
  DatosSolicitudPrestamo,
  EstadoConvenio,
  ItemPrestamoPendienteCierre,
  ObraSolicitudPrestamo,
  ReferenciaExposicionConvenio,
  RespuestaSolicitudPrestamo,
} from "../../domain/prestamo"

export type ResultadoRespuestaPrestamoRepositorio =
  | { estado: "actualizado"; convenio: ConvenioPrestamo }
  | { estado: "no_encontrado" }
  | { estado: "estado_invalido"; estadoActual: EstadoConvenio }

export type ResultadoFormalizacionConvenioRepositorio =
  | { estado: "actualizado"; convenio: ConvenioPrestamo }
  | { estado: "no_encontrado" }
  | { estado: "estado_invalido"; estadoActual: EstadoConvenio }

export type ResultadoCierreConvenioRepositorio =
  | { estado: "actualizado"; convenio: ConvenioPrestamo }
  | { estado: "no_encontrado" }
  | { estado: "estado_invalido"; estadoActual: EstadoConvenio }
  | { estado: "items_pendientes"; items: ItemPrestamoPendienteCierre[] }

// Puerto de salida: persistencia de convenios e ítems de préstamo.
export interface RepositorioConvenios {
  listar(filtros?: FiltrosConvenios): Promise<ConvenioListado[]>
  obtenerDetalle(id: number): Promise<ConvenioDetalle | null>
  existeConvenio(
    exhibitionId: number,
    externalMuseumId: number,
  ): Promise<boolean>
  existeMuseoExterno(id: number): Promise<boolean>
  obtenerExposicion(
    id: number,
  ): Promise<ReferenciaExposicionConvenio | null>
  obtenerObras(
    artworkIds: readonly number[],
  ): Promise<ObraSolicitudPrestamo[]>
  crearSolicitud(
    datos: DatosSolicitudPrestamo,
  ): Promise<ConvenioPrestamo>
  registrarRespuesta(
    id: number,
    respuesta: RespuestaSolicitudPrestamo,
  ): Promise<ResultadoRespuestaPrestamoRepositorio>
  formalizarConvenio(
    id: number,
    signedAt: string,
  ): Promise<ResultadoFormalizacionConvenioRepositorio>
  cerrarConvenio(id: number): Promise<ResultadoCierreConvenioRepositorio>
}
